const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { afterAll, beforeAll, describe, test } = require("@jest/globals");
const auditLogger = require("../services/auditLogger");
const User = require("../model/User");
const RevokedToken = require("../model/RevokedToken");
const {
    loginUser,
    logoutUser
} = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const TEST_SECRET = "test-jwt-secret-that-is-long-enough";

const createResponse = () => ({
    statusCode: null,
    body: null,
    cookies: {},
    clearedCookies: [],
    status(statusCode) {
        this.statusCode = statusCode;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
    cookie(name, value, options) {
        this.cookies[name] = { value, options };
        return this;
    },
    clearCookie(name, options) {
        this.clearedCookies.push({ name, options });
        return this;
    }
});

const runAuth = async (token, middleware = authMiddleware) => {
    const req = {
        headers: { authorization: `Bearer ${token}` },
        cookies: {}
    };
    const res = createResponse();
    let nextError = null;
    let passed = false;

    await middleware(req, res, (error) => {
        if (error) {
            nextError = error;
        } else {
            passed = true;
        }
    });

    return { req, res, nextError, passed };
};

const runRoleCheck = (user, ...roles) => {
    const req = { user };
    const res = createResponse();
    let passed = false;
    authorizeRoles(...roles)(req, res, () => {
        passed = true;
    });
    return { res, passed };
};

describe("JWT login, logout revocation, independent sessions, and authorization", () => {
    let originalSecret;
    let originalNodeEnv;
    let originalFindOne;
    let originalFindById;
    let originalExists;
    let originalUpdateOne;
    let originalAuditLog;
    const revokedHashes = new Set();
    const storedRevocations = new Map();
    let users;
    let adminToken;
    let adminSecondToken;
    let employeeToken;

    beforeAll(async () => {
        originalSecret = process.env.JWT_SECRET;
        originalNodeEnv = process.env.NODE_ENV;
        originalFindOne = User.findOne;
        originalFindById = User.findById;
        originalExists = RevokedToken.exists;
        originalUpdateOne = RevokedToken.updateOne;
        originalAuditLog = auditLogger.log;
        users = [
            {
                _id: new mongoose.Types.ObjectId(),
                fullName: "Admin User",
                email: "admin@example.com",
                role: "Admin",
                isActive: true,
                password: await bcrypt.hash("admin-password", 4)
            },
            {
                _id: new mongoose.Types.ObjectId(),
                fullName: "Employee User",
                email: "employee@example.com",
                role: "Employee",
                isActive: true,
                password: await bcrypt.hash("employee-password", 4)
            }
        ];

        process.env.JWT_SECRET = TEST_SECRET;
        process.env.NODE_ENV = "production";
        auditLogger.log = () => {};
        User.findOne = (filter) => ({
            select: async () => users.find((user) => user.email === filter.email) || null
        });
        User.findById = (id) => ({
            select: async () =>
                users.find((user) => String(user._id) === String(id)) || null
        });
        RevokedToken.exists = async ({ tokenHash }) => revokedHashes.has(tokenHash);
        RevokedToken.updateOne = async (filter, update) => {
            revokedHashes.add(filter.tokenHash);
            storedRevocations.set(filter.tokenHash, update.$setOnInsert);
            return { acknowledged: true, upsertedCount: 1 };
        };
    });

    afterAll(() => {
        if (originalSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalSecret;
        }
        if (originalNodeEnv === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = originalNodeEnv;
        }
        User.findOne = originalFindOne;
        User.findById = originalFindById;
        RevokedToken.exists = originalExists;
        RevokedToken.updateOne = originalUpdateOne;
        auditLogger.log = originalAuditLog;
    });

    test("login issues independent signed access tokens", async () => {
            const adminResponse = createResponse();
            await loginUser(
                {
                    body: {
                        email: " ADMIN@example.com ",
                        password: "admin-password"
                    }
                },
                adminResponse,
                (error) => {
                    throw error;
                }
            );
            adminToken = adminResponse.body.token;

            const adminSecondResponse = createResponse();
            await loginUser(
                {
                    body: {
                        email: "admin@example.com",
                        password: "admin-password"
                    }
                },
                adminSecondResponse,
                (error) => {
                    throw error;
                }
            );
            adminSecondToken = adminSecondResponse.body.token;

            const employeeResponse = createResponse();
            await loginUser(
                {
                    body: {
                        email: "employee@example.com",
                        password: "employee-password"
                    }
                },
                employeeResponse,
                (error) => {
                    throw error;
                }
            );
            employeeToken = employeeResponse.body.token;

            assert.equal(adminResponse.statusCode, 200);
            assert.equal(employeeResponse.statusCode, 200);
            assert.equal(adminResponse.cookies.token.value, adminToken);
            assert.equal(adminResponse.cookies.token.options.secure, true);
            assert.equal(adminResponse.cookies.token.options.sameSite, "none");
            assert.notEqual(adminToken, adminSecondToken);
            assert.notEqual(adminToken, employeeToken);
            assert.equal(
                jwt.verify(adminToken, TEST_SECRET).id,
                String(users[0]._id)
            );
            assert.equal(jwt.verify(employeeToken, TEST_SECRET).role, "Employee");
            assert.ok(jwt.verify(adminToken, TEST_SECRET).jti);
    });

    test("active sessions pass authentication and enforce roles", async () => {
            const adminResult = await runAuth(adminToken);
            const employeeResult = await runAuth(employeeToken);

            assert.equal(adminResult.passed, true);
            assert.equal(adminResult.req.user.role, "Admin");
            assert.equal(employeeResult.passed, true);
            assert.equal(employeeResult.req.user.role, "Employee");
            assert.equal(runRoleCheck(adminResult.req.user, "Admin").passed, true);

            const forbidden = runRoleCheck(employeeResult.req.user, "Admin");
            assert.equal(forbidden.passed, false);
            assert.equal(forbidden.res.statusCode, 403);
    });

    test("logout revokes only the supplied session and is repeatable", async () => {
            const authenticatedAdmin = await runAuth(adminToken);
            const firstLogout = createResponse();
            await logoutUser(authenticatedAdmin.req, firstLogout, (error) => {
                throw error;
            });

            assert.equal(firstLogout.statusCode, 200);
            assert.equal(firstLogout.clearedCookies[0].name, "token");
            assert.equal(firstLogout.clearedCookies[0].options.secure, true);
            assert.equal(firstLogout.clearedCookies[0].options.sameSite, "none");
            assert.equal(revokedHashes.size, 1);
            const [tokenHash, storedRevocation] = [...storedRevocations.entries()][0];
            assert.match(tokenHash, /^[a-f0-9]{64}$/);
            assert.notEqual(tokenHash, adminToken);
            assert.ok(storedRevocation.expiresAt instanceof Date);

            const rejectedAdmin = await runAuth(adminToken);
            assert.equal(rejectedAdmin.passed, false);
            assert.equal(rejectedAdmin.res.statusCode, 401);

            const stillActiveAdminSession = await runAuth(adminSecondToken);
            assert.equal(stillActiveAdminSession.passed, true);

            const repeatedLogoutAuth = await runAuth(
                adminToken,
                authMiddleware.allowRevoked
            );
            const repeatedLogout = createResponse();
            await logoutUser(repeatedLogoutAuth.req, repeatedLogout, (error) => {
                throw error;
            });
            assert.equal(repeatedLogout.statusCode, 200);

            const stillActiveEmployee = await runAuth(employeeToken);
            assert.equal(stillActiveEmployee.passed, true);
            assert.equal(revokedHashes.size, 1);

            const employeeAuth = await runAuth(employeeToken);
            const employeeLogout = createResponse();
            await logoutUser(employeeAuth.req, employeeLogout, (error) => {
                throw error;
            });
            assert.equal(employeeLogout.statusCode, 200);
            assert.equal((await runAuth(adminSecondToken)).passed, true);
    });

    test("expired and malformed JWTs are rejected", async () => {
            const expiredToken = jwt.sign(
                { id: String(users[0]._id) },
                TEST_SECRET,
                { algorithm: "HS256", expiresIn: -1 }
            );
            const expired = await runAuth(expiredToken);
            const malformed = await runAuth("not-a-jwt");

            assert.equal(expired.res.statusCode, 401);
            assert.match(expired.res.body.message, /expired/i);
            assert.equal(malformed.res.statusCode, 401);
            assert.match(malformed.res.body.message, /invalid/i);
    });

    test("revocation database failures fail closed", async () => {
            const databaseError = new Error("database unavailable");
            RevokedToken.exists = async () => {
                throw databaseError;
            };

            const result = await runAuth(employeeToken);
            assert.equal(result.passed, false);
            assert.equal(result.req.user, undefined);
            assert.equal(result.nextError, databaseError);
    });

    test("logout does not report success when persistence fails", async () => {
            const databaseError = new Error("revocation write failed");
            RevokedToken.updateOne = async () => {
                throw databaseError;
            };
            const response = createResponse();
            let nextError;

            await logoutUser(
                {
                    auth: {
                        tokenHash: "a".repeat(64),
                        expiresAt: new Date(Date.now() + 60_000)
                    }
                },
                response,
                (error) => {
                    nextError = error;
                }
            );

            assert.equal(response.statusCode, null);
            assert.equal(response.clearedCookies.length, 0);
            assert.equal(nextError, databaseError);
    });

    test("revocation model defines unique and TTL indexes", () => {
            const indexes = RevokedToken.schema.indexes();
            assert.ok(indexes.some(([keys, options]) =>
                keys.tokenHash === 1 && options.unique === true
            ));
            assert.ok(indexes.some(([keys, options]) =>
                keys.expiresAt === 1 && options.expireAfterSeconds === 0
            ));
    });
});
