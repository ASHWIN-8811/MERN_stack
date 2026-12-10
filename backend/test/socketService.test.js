const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { test } = require("@jest/globals");
const RevokedToken = require("../model/RevokedToken");
const User = require("../model/User");
const {
    initializeSocketServer,
    notifyTaskAssigned
} = require("../services/socketService");

test("socket sessions authenticate employees and deliver assignments to their room", async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindById = User.findById;
    const originalExists = RevokedToken.exists;
    const secret = "socket-test-secret";
    const employee = { _id: "employee-1", role: "Employee", isActive: true };
    const handlers = {};
    const emitted = [];
    const joinedRooms = [];
    const io = {
        use(middleware) {
            this.middleware = middleware;
        },
        on(event, handler) {
            handlers[event] = handler;
        },
        to(room) {
            return {
                emit(event, payload) {
                    emitted.push({ room, event, payload });
                }
            };
        }
    };

    process.env.JWT_SECRET = secret;
    User.findById = (id) => ({
        select: async () => (id === employee._id ? employee : null)
    });
    RevokedToken.exists = async () => false;

    try {
        initializeSocketServer(io);
        const token = jwt.sign({ id: employee._id }, secret, {
            expiresIn: "1h",
            algorithm: "HS256"
        });
        const socket = {
            handshake: {
                headers: { cookie: `token=${encodeURIComponent(token)}` }
            },
            data: {},
            join(room) {
                joinedRooms.push(room);
            },
            on(event, handler) {
                if (event === "disconnect") {
                    this.disconnectHandler = handler;
                }
            },
            disconnect() {}
        };
        let authError;

        await io.middleware(socket, (error) => {
            authError = error;
        });
        assert.equal(authError, undefined);
        assert.equal(socket.user, employee);

        handlers.connection(socket);
        assert.ok(joinedRooms.includes("user:employee-1"));
        assert.ok(joinedRooms.includes(`session:${socket.data.tokenHash}`));
        socket.disconnectHandler();

        notifyTaskAssigned(
            {
                _id: "task-1",
                title: "Prepare release",
                description: "Release checklist",
                priority: "High",
                dueDate: "2026-12-10",
                assignedTo: { _id: employee._id },
                project: { name: "PulseWorks" }
            },
            "Admin User"
        );

        assert.deepEqual(emitted, [
            {
                room: "user:employee-1",
                event: "task:assigned",
                payload: {
                    task: {
                        id: "task-1",
                        title: "Prepare release",
                        description: "Release checklist",
                        priority: "High",
                        dueDate: "2026-12-10",
                        project: "PulseWorks"
                    },
                    assignedBy: "Admin User"
                }
            }
        ]);

        RevokedToken.exists = async () => true;
        let revokedError;
        await io.middleware(socket, (error) => {
            revokedError = error;
        });
        assert.match(revokedError.message, /revoked/);
    } finally {
        User.findById = originalFindById;
        RevokedToken.exists = originalExists;
        if (originalSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalSecret;
        }
    }
});
