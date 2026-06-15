const express = require("express");
const db = require("../config/db");
const { verifyToken, allowRoles, inventoryEditorsOnly } = require("../middleware/authMiddleware");

const router = express.Router();
const allowedStatuses = ["Available", "Low Stock", "Out of Stock", "Overstock"];

function validateInventoryPayload(req, res, next) {
  const { product_name, category, stock, price, status } = req.body;

  if (!product_name || !category || stock === undefined || price === undefined) {
    return res.status(400).json({ message: "Product name, category, stock and price are required" });
  }

  if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
    return res.status(400).json({ message: "Stock must be a non-negative whole number" });
  }

  if (Number.isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ message: "Price must be a non-negative number" });
  }

  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid inventory status" });
  }

  req.body.product_name = String(product_name).trim();
  req.body.category = String(category).trim();
  req.body.stock = Number(stock);
  req.body.price = Number(price);
  req.body.status = status || "Available";
  next();
}

router.get("/", verifyToken, allowRoles("admin", "manager", "analyst"), async (req, res) => {
  try {
    const search = req.query.search || "";
    const category = req.query.category || "";

    const [rows] = await db.query(
      `SELECT * FROM inventory_items
       WHERE product_name LIKE ?
       AND category LIKE ?
       ORDER BY id DESC`,
      [`%${search}%`, `%${category}%`]
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch inventory", error: error.message });
  }
});

router.post("/", verifyToken, inventoryEditorsOnly, validateInventoryPayload, async (req, res) => {
  try {
    const { product_name, category, stock, price, status } = req.body;

    await db.query(
      `INSERT INTO inventory_items 
       (product_name, category, stock, price, status)
       VALUES (?, ?, ?, ?, ?)`,
      [product_name, category, stock, price, status || "Available"]
    );

    res.status(201).json({ message: "Inventory item added" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Inventory item already exists for this category" });
    }

    res.status(500).json({ message: "Failed to add item", error: error.message });
  }
});

router.put("/:id", verifyToken, inventoryEditorsOnly, validateInventoryPayload, async (req, res) => {
  try {
    const { product_name, category, stock, price, status } = req.body;

    await db.query(
      `UPDATE inventory_items
       SET product_name = ?, category = ?, stock = ?, price = ?, status = ?
       WHERE id = ?`,
      [product_name, category, stock, price, status, req.params.id]
    );

    res.json({ message: "Inventory item updated" });
  } catch (error) {
    res.status(500).json({ message: "Failed to update item", error: error.message });
  }
});

router.delete("/:id", verifyToken, inventoryEditorsOnly, async (req, res) => {
  try {
    await db.query("DELETE FROM inventory_items WHERE id = ?", [req.params.id]);
    res.json({ message: "Inventory item deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete item", error: error.message });
  }
});

module.exports = router;
