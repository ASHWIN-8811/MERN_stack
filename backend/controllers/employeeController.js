// In-memory employees array for Task 8 (Express API with Helmet & CORS)
let employees = [
    {
        id: 1,
        name: "Aarav Mehta",
        email: "aarav.mehta@pulseworks.ai",
        department: "Engineering",
        role: "Frontend Developer"
    },
    {
        id: 2,
        name: "Sophia Chen",
        email: "sophia.chen@pulseworks.ai",
        department: "Product",
        role: "UI/UX Designer"
    },
    {
        id: 3,
        name: "Liam Brooks",
        email: "liam.brooks@pulseworks.ai",
        department: "Engineering",
        role: "Backend Developer"
    },
    {
        id: 4,
        name: "Maya Patel",
        email: "maya.patel@pulseworks.ai",
        department: "Quality Assurance",
        role: "QA Engineer"
    }
];

let nextEmployeeId = 5;

const parseNumericId = (rawId) => {
    if (!/^\d+$/.test(String(rawId))) {
        return null;
    }
    return Number(rawId);
};

// GET /api/employees
const getAllEmployees = (req, res) => {
    res.status(200).json({ employees });
};

// GET /api/employees/:id
const getEmployeeById = (req, res) => {
    const id = parseNumericId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "Invalid employee ID" });
    }

    const employee = employees.find((item) => item.id === id);
    if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json({ employee });
};

// POST /api/employees
const createEmployee = (req, res) => {
    const { name, email, department, role } = req.body || {};

    if (!name || !email || !department || !role) {
        return res.status(400).json({
            message: "Name, email, department, and role are required"
        });
    }

    const newEmployee = {
        id: nextEmployeeId,
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        department: String(department).trim(),
        role: String(role).trim()
    };

    nextEmployeeId += 1;
    employees.push(newEmployee);

    res.status(201).json({
        message: "Employee added successfully!",
        employee: newEmployee
    });
};

// PUT /api/employees/:id
const updateEmployee = (req, res) => {
    const id = parseNumericId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "Invalid employee ID" });
    }

    const index = employees.findIndex((item) => item.id === id);
    if (index === -1) {
        return res.status(404).json({ message: "Employee not found" });
    }

    const { name, email, department, role } = req.body || {};
    if (!name || !email || !department || !role) {
        return res.status(400).json({
            message: "Name, email, department, and role are required"
        });
    }

    employees[index] = {
        id,
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        department: String(department).trim(),
        role: String(role).trim()
    };

    res.status(200).json({
        message: "Employee updated successfully!",
        employee: employees[index]
    });
};

// DELETE /api/employees/:id
const deleteEmployee = (req, res) => {
    const id = parseNumericId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "Invalid employee ID" });
    }

    const index = employees.findIndex((item) => item.id === id);
    if (index === -1) {
        return res.status(404).json({ message: "Employee not found" });
    }

    const [removed] = employees.splice(index, 1);

    res.status(200).json({
        message: "Employee deleted successfully!",
        employee: removed
    });
};

module.exports = {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    deleteEmployee
};
