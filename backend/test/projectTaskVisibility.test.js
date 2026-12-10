const assert = require("node:assert/strict");
const { test } = require("@jest/globals");
const Project = require("../model/Project");
const Task = require("../model/Task");
const { getProjectTasks } = require("../controllers/projectController");

const createQuery = (result) => ({
    populate() {
        return this;
    },
    select() {
        return this;
    },
    sort() {
        return this;
    },
    then(resolve, reject) {
        return Promise.resolve(result).then(resolve, reject);
    }
});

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

test("project task lists show teammates' assignments only to project members", async () => {
    const originalFindById = Project.findById;
    const originalExists = Task.exists;
    const originalFind = Task.find;
    const project = {
        _id: "project-1",
        manager: { _id: "manager-1" },
        team: {
            leader: "leader-1",
            members: ["employee-1"]
        }
    };
    const projectTasks = [
        {
            _id: "task-1",
            title: "Prepare release notes",
            assignedEmployee: "Old assignee label",
            assignedTo: { fullName: "Teammate One" },
            priority: "High",
            status: "In Progress",
            dueDate: new Date("2026-12-10T00:00:00.000Z")
        }
    ];
    let taskQueries = 0;

    Project.findById = () => createQuery(project);
    Task.exists = async () => false;
    Task.find = () => {
        taskQueries += 1;
        return createQuery(projectTasks);
    };

    try {
        const memberResponse = createResponse();
        await getProjectTasks(
            {
                params: { id: project._id },
                user: { _id: "employee-1", role: "Employee" }
            },
            memberResponse,
            (error) => {
                throw error;
            }
        );

        assert.equal(memberResponse.statusCode, 200);
        assert.equal(memberResponse.body.tasks[0].assignedEmployee, "Teammate One");
        assert.equal(memberResponse.body.tasks[0].title, "Prepare release notes");

        project.team.members = ["employee-2"];
        const otherResponse = createResponse();
        await getProjectTasks(
            {
                params: { id: project._id },
                user: { _id: "employee-1", role: "Employee" }
            },
            otherResponse,
            (error) => {
                throw error;
            }
        );

        assert.equal(otherResponse.statusCode, 403);
        assert.equal(taskQueries, 1);
    } finally {
        Project.findById = originalFindById;
        Task.exists = originalExists;
        Task.find = originalFind;
    }
});
