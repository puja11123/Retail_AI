const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "kapa_retail_db",
});

const users = [
  {
    id: 1,
    name: "Admin User",
    email: "admin@kapa.com",
    password_hash: "$2b$10$gs6Ec51lA32PAPM8WMP1xeHKIAX/o1atcm59HLtfiSeua1OV5.4fm",
    role: "admin",
    is_active: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    name: "Store Manager",
    email: "manager@kapa.com",
    password_hash: "$2b$10$gs6Ec51lA32PAPM8WMP1xeHKIAX/o1atcm59HLtfiSeua1OV5.4fm",
    role: "manager",
    is_active: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    name: "Retail Analyst",
    email: "analyst@kapa.com",
    password_hash: "$2b$10$gs6Ec51lA32PAPM8WMP1xeHKIAX/o1atcm59HLtfiSeua1OV5.4fm",
    role: "analyst",
    is_active: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 4,
    name: "Store Viewer",
    email: "viewer@kapa.com",
    password_hash: "$2b$10$gs6Ec51lA32PAPM8WMP1xeHKIAX/o1atcm59HLtfiSeua1OV5.4fm",
    role: "viewer",
    is_active: 1,
    created_at: new Date().toISOString(),
  },
];

const dashboardKpis = [
  ["ceo", "Revenue", "$1.42B", "+8.6%", "vs. last quarter", "up"],
  ["ceo", "Profit margin", "31.4%", "+1.8 pts", "mix and markdown control", "up"],
  ["ceo", "Store growth", "6.9%", "+2.1 pts", "same-store sales", "up"],
  ["ceo", "Customer satisfaction", "87.2", "-1.4 pts", "availability drag", "down"],
  ["ceo", "Inventory turnover", "13.1x", "+0.6x", "rolling 12 months", "up"],
  ["store", "Daily visitors", "184.6K", "+7.2%", "today vs. baseline", "up"],
  ["store", "Conversion rate", "38.4%", "+2.6 pts", "assisted selling lift", "up"],
  ["store", "Average basket", "$46.20", "-$1.80", "promo mix effect", "down"],
  ["store", "Revenue per store", "$312K", "+5.1%", "daily average", "up"],
  ["inventory", "Inventory health", "82.5", "-3.2 pts", "availability pressure", "down"],
  ["inventory", "Days of supply", "24.8", "+1.1 days", "network average", "watch"],
  ["inventory", "Stock-out risk", "14.6%", "+4.2 pts", "next 7 days", "down"],
  ["inventory", "Overstock risk", "9.8%", "-1.7 pts", "markdown exposure", "up"],
  ["inventory", "Dead inventory", "$18.4M", "-$2.1M", "aged over 120 days", "up"],
  ["supply", "OTIF delivery", "92.4%", "+2.7 pts", "on-time in-full", "up"],
  ["supply", "Forecast accuracy", "91.8%", "+4.1 pts", "weekly SKU/store", "up"],
  ["pricing", "Promo ROI", "3.7x", "+0.6x", "active campaigns", "up"],
  ["pricing", "Markdown leakage", "$4.2M", "-$860K", "vs. baseline", "up"],
].map(([screen, label, value, delta, note, status], index) => ({
  id: index + 1,
  screen,
  label,
  value,
  delta,
  note,
  status,
}));

const inventoryItems = [
  ["Fresh Berries Family Pack", "Fresh Grocery", 320, 6.99, "Available"],
  ["Wireless Phone Charger", "Electronics", 42, 19.99, "Low Stock"],
  ["Flat Pack Shelving Unit", "Home Furniture", 11300, 79.0, "Overstock"],
  ["Denim Straight Fit Jeans", "Apparel", 58, 44.5, "Low Stock"],
  ["Outdoor Patio Chair", "Seasonal", 38400, 29.99, "Overstock"],
  ["Small Kitchen Blender", "Appliances", 16900, 54.99, "Overstock"],
  ["Leafy Greens Bundle", "Fresh Grocery", 0, 3.49, "Out of Stock"],
].map(([product_name, category, stock, price, status], index) => ({
  id: index + 1,
  product_name,
  category,
  stock,
  price,
  status,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}));

let usingMemoryFallback = false;

function like(value, pattern) {
  return value.toLowerCase().includes(String(pattern).replaceAll("%", "").toLowerCase());
}

function duplicateError(message) {
  const error = new Error(message);
  error.code = "ER_DUP_ENTRY";
  return error;
}

async function memoryQuery(sql, params = []) {
  const normalizedSql = sql.replace(/\s+/g, " ").trim().toLowerCase();

  if (normalizedSql.startsWith("select id from users where email")) {
    return [users.filter((user) => user.email === params[0]).map(({ id }) => ({ id }))];
  }

  if (normalizedSql.startsWith("select * from users where email")) {
    return [users.filter((user) => user.email === params[0])];
  }

  if (normalizedSql.startsWith("insert into users")) {
    const [name, email, password_hash, role] = params;
    if (users.some((user) => user.email === email)) {
      throw duplicateError("Duplicate email");
    }

    users.push({
      id: users.length ? Math.max(...users.map((user) => user.id)) + 1 : 1,
      name,
      email,
      password_hash,
      role,
      is_active: 1,
      created_at: new Date().toISOString(),
    });
    return [{ affectedRows: 1 }];
  }

  if (normalizedSql.startsWith("select label, value, delta, note, status from dashboard_kpis")) {
    return [
      dashboardKpis
        .filter((kpi) => kpi.screen === params[0])
        .map(({ label, value, delta, note, status }) => ({ label, value, delta, note, status })),
    ];
  }

  if (normalizedSql.startsWith("select * from inventory_items")) {
    const [search, category] = params;
    return [
      inventoryItems
        .filter((item) => like(item.product_name, search) && like(item.category, category))
        .sort((a, b) => b.id - a.id),
    ];
  }

  if (normalizedSql.startsWith("insert into inventory_items")) {
    const [product_name, category, stock, price, status] = params;
    if (inventoryItems.some((item) => item.product_name === product_name && item.category === category)) {
      throw duplicateError("Duplicate inventory item");
    }

    inventoryItems.push({
      id: inventoryItems.length ? Math.max(...inventoryItems.map((item) => item.id)) + 1 : 1,
      product_name,
      category,
      stock,
      price,
      status,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    return [{ affectedRows: 1 }];
  }

  if (normalizedSql.startsWith("update inventory_items")) {
    const [product_name, category, stock, price, status, id] = params;
    const item = inventoryItems.find((entry) => entry.id === Number(id));
    if (item) {
      Object.assign(item, { product_name, category, stock, price, status, updated_at: new Date().toISOString() });
    }
    return [{ affectedRows: item ? 1 : 0 }];
  }

  if (normalizedSql.startsWith("delete from inventory_items")) {
    const index = inventoryItems.findIndex((item) => item.id === Number(params[0]));
    if (index >= 0) {
      inventoryItems.splice(index, 1);
    }
    return [{ affectedRows: index >= 0 ? 1 : 0 }];
  }

  if (normalizedSql.startsWith("select id, name, email, role, is_active, created_at from users")) {
    return [
      users
        .map(({ id, name, email, role, is_active, created_at }) => ({ id, name, email, role, is_active, created_at }))
        .sort((a, b) => b.id - a.id),
    ];
  }

  if (normalizedSql.startsWith("update users set role")) {
    const [role, is_active, id] = params;
    const user = users.find((entry) => entry.id === Number(id));
    if (user) {
      Object.assign(user, { role, is_active });
    }
    return [{ affectedRows: user ? 1 : 0 }];
  }

  throw new Error(`Memory database does not support query: ${sql}`);
}

module.exports = {
  async query(sql, params) {
    if (usingMemoryFallback) {
      return memoryQuery(sql, params);
    }

    try {
      return await db.query(sql, params);
    } catch (error) {
      const fallbackCodes = new Set(["ER_ACCESS_DENIED_ERROR", "ECONNREFUSED", "ENOTFOUND", "ER_BAD_DB_ERROR"]);
      if (!fallbackCodes.has(error.code)) {
        throw error;
      }

      usingMemoryFallback = true;
      console.warn(`MySQL unavailable (${error.code}); using in-memory demo data.`);
      return memoryQuery(sql, params);
    }
  },
};
