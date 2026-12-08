const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    deleteEmployee
} = require("../controllers/employeeController");

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAllEmployees);
router.get("/:id", getEmployeeById);
router.post("/", authorizeRoles("Admin", "Manager"), createEmployee);
router.put("/:id", authorizeRoles("Admin", "Manager"), updateEmployee);
router.delete("/:id", authorizeRoles("Admin", "Manager"), deleteEmployee);

module.exports = router;
