# KAPA Retail Functional Prototype Architecture

```text
[Browser Frontend]
  kapa-retail-command-center.html
  - Login / Registration
  - Role-based dashboard visibility
  - KPI fetch
  - Inventory CRUD with search/filter
  - Admin user management
          |
          | HTTP JSON API
          v
[Node.js + Express Backend]
  /api/auth       register, login
  /api/kpis       dashboard KPI data
  /api/inventory  CRUD + search/filter
  /api/admin      user role/status management
          |
          | mysql2 connection pool
          v
[MySQL Database]
  users
  dashboard_kpis
  inventory_items
```
