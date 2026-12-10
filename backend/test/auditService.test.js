const assert = require("node:assert/strict");
const { test } = require("@jest/globals");
const auditLogger = require("../services/auditLogger");
const { recordUserAction } = require("../services/auditService");

test("user action audit entries identify the actor and action without request data", () => {
    const originalLog = auditLogger.log;
    const entries = [];
    auditLogger.log = (entry) => entries.push(entry);

    try {
        recordUserAction(
            {
                user: {
                    _id: "user-123",
                    fullName: "Alex Admin",
                    email: "alex@example.com",
                    role: "Admin"
                }
            },
            {
                action: "updated",
                entity: "task",
                entityId: "task-456",
                details: { status: "Completed" }
            }
        );

        assert.deepEqual(entries[0], {
            level: "info",
            message: "updated task",
            type: "audit",
            action: "updated",
            entity: "task",
            entityId: "task-456",
            actor: {
                id: "user-123",
                name: "Alex Admin",
                email: "alex@example.com",
                role: "Admin"
            },
            details: { status: "Completed" }
        });
        assert.equal("request" in entries[0], false);
        assert.equal("response" in entries[0], false);
    } finally {
        auditLogger.log = originalLog;
    }
});
