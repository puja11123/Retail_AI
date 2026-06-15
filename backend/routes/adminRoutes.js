const express = require("express");
const db = require("../config/db");
const { verifyToken, allowRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/users", verifyToken, allowRoles("admin"), async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, email, role, is_active, created_at FROM users ORDER BY id DESC"
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
});

router.put("/users/:id", verifyToken, allowRoles("admin"), async (req, res) => {
  try {
    const { role, is_active } = req.body;

    const allowedRoles = ["admin", "manager", "analyst", "viewer"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    if (![0, 1].includes(Number(is_active))) {
      return res.status(400).json({ message: "Invalid account status" });
    }

    await db.query(
      "UPDATE users SET role = ?, is_active = ? WHERE id = ?",
      [role, Number(is_active), req.params.id]
    );

    res.json({ message: "User updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to update user", error: error.message });
  }
});

module.exports = router;
