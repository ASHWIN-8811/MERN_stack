const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const { test } = require("@jest/globals");
const RevokedToken = require("../model/RevokedToken");
const User = require("../model/User");
const logRoutes = require("../routes/logRoutes");

test("log endpoint requires an authenticated Admin", async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindById = User.findById;
    const originalExists = RevokedToken.exists;
    const secret = "test-jwt-secret-for-admin-log-route";
    process.env.JWT_SECRET = secret;
    User.findById = (id) => ({
        select: async () => ({
            _id: id,
            role: id === "admin-id" ? "Admin" : "Employee",
            isActive: true
        })
    });
    RevokedToken.exists = async () => false;

    const app = express();
    app.use("/api/logs", logRoutes);
    const server = app.listen(0);

    try {
        await new Promise((resolve) => server.once("listening", resolve));
        const address = server.address();
        const requestLogs = async (id) => {
            const token = jwt.sign({ id }, secret, { expiresIn: "1h" });
            return fetch(`http://127.0.0.1:${address.port}/api/logs`, {
                headers: { Authorization: `Bearer ${token}` }
            });
        };

        const adminResponse = await requestLogs("admin-id");
        const employeeResponse = await requestLogs("employee-id");
        const anonymousResponse = await fetch(
            `http://127.0.0.1:${address.port}/api/logs`
        );

        assert.equal(adminResponse.status, 200);
        const { logs } = await adminResponse.json();
        assert.ok(Array.isArray(logs));
        assert.ok(
            logs.every(
                (entry) =>
                    entry.type === "audit" &&
                    entry.actor &&
                    entry.action &&
                    !("method" in entry) &&
                    !("statusCode" in entry)
            )
        );
        assert.equal(employeeResponse.status, 403);
        assert.equal(anonymousResponse.status, 401);
    } finally {
        await new Promise((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
        });
        if (originalSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalSecret;
        }
        User.findById = originalFindById;
        RevokedToken.exists = originalExists;
    }
});
