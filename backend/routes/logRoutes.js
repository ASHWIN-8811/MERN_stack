const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getLogs } = require("../controllers/logController");

const router = express.Router();

router.get("/", authMiddleware, authorizeRoles("Admin"), getLogs);

module.exports = router;
