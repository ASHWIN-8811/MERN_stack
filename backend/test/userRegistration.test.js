const assert = require("node:assert/strict");
const { test } = require("node:test");
const User = require("../model/User");
const { createUser } = require("../controllers/userController");

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(statusCode) {
        this.statusCode = statusCode;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    }
});

test("registration only allows Admins to assign roles and inactive status", async () => {
    const originalFindOne = User.findOne;
    const originalSave = User.prototype.save;

    User.findOne = async () => null;
    User.prototype.save = async function saveUser() {
        return this;
    };

    try {
        const publicResponse = createResponse();
        await createUser(
            {
                body: {
                    fullName: "Public User",
                    email: "public@example.com",
                    password: "password123",
                    role: "Admin",
                    isActive: false
                }
            },
            publicResponse,
            (error) => {
                throw error;
            }
        );

        assert.equal(publicResponse.statusCode, 201);
        assert.equal(publicResponse.body.user.role, "Employee");
        assert.equal(publicResponse.body.user.isActive, true);

        const adminResponse = createResponse();
        await createUser(
            {
                user: { role: "Admin" },
                body: {
                    fullName: "Managed User",
                    email: "managed@example.com",
                    password: "password123",
                    role: "Manager",
                    isActive: false
                }
            },
            adminResponse,
            (error) => {
                throw error;
            }
        );

        assert.equal(adminResponse.statusCode, 201);
        assert.equal(adminResponse.body.user.role, "Manager");
        assert.equal(adminResponse.body.user.isActive, false);
    } finally {
        User.findOne = originalFindOne;
        User.prototype.save = originalSave;
    }
});
