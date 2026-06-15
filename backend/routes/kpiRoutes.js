const express = require("express");
const db = require("../config/db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:screen", verifyToken, async (req, res) => {
  try {
    const screenAccess = {
      admin: ["ceo", "store", "inventory", "supply", "cx", "pricing"],
      manager: ["store", "inventory", "supply", "pricing"],
      analyst: ["ceo", "inventory", "supply", "cx", "pricing"],
      viewer: ["ceo"],
    };

    if (!screenAccess[req.user.role]?.includes(req.params.screen)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const [rows] = await db.query(
      "SELECT label, value, delta, note, status FROM dashboard_kpis WHERE screen = ?",
      [req.params.screen]
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch KPIs", error: error.message });
  }
});

module.exports = router;
