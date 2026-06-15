# KAPA Retail Command Center - Functional Full-Stack Prototype

This project converts the static AI retail dashboard into a functional prototype with login, registration, MySQL-backed KPIs, inventory CRUD, search/filter, admin role management, and logout.

## Completed assignment requirements

- Login with email/password validation and error handling
- Registration stored in MySQL with duplicate email prevention
- Role-based access:
  - `admin`: dashboard, inventory CRUD, admin panel
  - `manager`: dashboard and inventory CRUD
  - `analyst` / `viewer`: dashboard and read-only inventory
- Dashboard KPI cards load from MySQL through `/api/kpis/:screen`
- Inventory CRUD module aligned to retail inventory management
- Search and category filter for inventory records
- Admin panel to view users, change roles, and activate/deactivate accounts
- Logout returns to the login screen
- Clean frontend-backend-MySQL API structure

## Default demo users

Import the SQL schema first. All seeded users use this password:

```text
Password@123
```

```text
admin@kapa.com     admin
manager@kapa.com   manager
analyst@kapa.com   analyst
```

## Setup

### 1. Create database and tables

Open MySQL Command Line or MySQL Workbench and run:

```sql
SOURCE path/to/project/database/schema.sql.txt;
```

Or paste the full contents of `database/schema.sql.txt` into MySQL and execute it.

### 2. Configure backend

Edit `backend/.env` if your MySQL username/password/database differs:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=kapa_retail_db
JWT_SECRET=kapa_secret_key
```

### 3. Start backend

```bash
cd backend
npm install
npm start
```

The API runs at:

```text
http://localhost:5000
```

### 4. Start frontend

Open this file in the browser:

```text
frontend/kapa-retail-command-center.html
```

Login with `admin@kapa.com` and `Password@123` to test every workflow.

## API routes

```text
POST   /api/auth/register
POST   /api/auth/login
GET    /api/kpis/:screen
GET    /api/inventory?search=&category=
POST   /api/inventory
PUT    /api/inventory/:id
DELETE /api/inventory/:id
GET    /api/admin/users
PUT    /api/admin/users/:id
```

## Architecture

See `docs/architecture-diagram.md`.

## Screenshots

A `screenshots/README.md` checklist is included for the required workflow screenshots after running the project locally.
