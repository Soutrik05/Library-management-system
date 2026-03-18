# 📚 LibraryMS — Library Management System

A full-stack Library Management System built with **React**, **Flask**, and **SQLite**. Supports role-based access for admins and members, complete book and member management, book issuing/returning with automatic fine calculation, and a transaction history dashboard.

---

## 🖼 Features

### 👤 Authentication & Roles
- JWT-based login for both **Admin** and **Member** roles
- Admin can create member accounts with auto-generated Member IDs
- Role-based route protection on both frontend and backend
- Members can only view their own data

### 📖 Book Management *(Admin)*
- Add, edit, and delete books with full metadata (title, author, ISBN, genre, publisher, year, copies)
- Real-time available copy tracking
- Search books by title, author, or ISBN with pagination
- Prevents deletion of books with active issues

### 👥 Member Management *(Admin)*
- Register new members with auto-assigned Member IDs
- Edit member info, activate/deactivate accounts
- View count of currently issued books per member
- Prevents deletion of members with active issues

### 🔁 Transactions
- **Issue a book** — Searchable dropdowns for book and member selection; configurable loan duration
- **Return a book** — Confirms return with automatic overdue detection
- **Fine Calculation** — ₹2/day for overdue books, with fine-paid tracking
- **Transaction History** — Full history with filters (status, date range, search)
- Auto-marks issued books as `overdue` when past due date

### 📊 Dashboard
- **Admin:** Total books, active members, issued/overdue counts, returned today, pending fines, recent transactions, popular books
- **Member:** Active books, overdue count, pending fine, currently borrowed books list

---

## 🛠 Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | React 18, React Router v6, Axios  |
| Backend   | Python 3, Flask, Flask-JWT-Extended, Flask-CORS |
| Database  | SQLite (via Python's `sqlite3`)   |
| Auth      | JWT (JSON Web Tokens)             |
| Styling   | Custom CSS (no UI framework)      |

---

## 📁 Project Structure

```
library-management-system/
├── backend/
│   ├── app.py                  # Flask app entry point
│   ├── database.py             # DB init, schema, seed
│   ├── requirements.txt
│   └── routes/
│       ├── auth.py             # Login, register member, profile
│       ├── books.py            # Book CRUD + search
│       ├── members.py          # Member CRUD
│       ├── transactions.py     # Issue, return, history
│       └── dashboard.py        # Stats API
│
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx             # Routes + protected routes
        ├── index.js
        ├── index.css           # Global design system
        ├── context/
        │   └── AuthContext.jsx # Global auth state (JWT)
        ├── utils/
        │   └── api.js          # Axios instance w/ interceptors
        └── pages/
            ├── Login.jsx
            ├── Dashboard.jsx
            ├── Books.jsx
            ├── Members.jsx
            ├── Transactions.jsx
            └── MyTransactions.jsx
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.9+
- Node.js 18+
- npm or yarn

---

### Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate        # macOS/Linux
venv\Scripts\activate           # Windows

# Install dependencies
pip install -r requirements.txt

# Start the Flask server (auto-initializes DB)
python app.py
```

The backend runs at **http://localhost:5000**

> On first run, the database is created automatically with a default admin account.

---

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the React dev server
npm start
```

The frontend runs at **http://localhost:3000**

> The React app proxies `/api/*` requests to `http://localhost:5000` via the `proxy` field in `package.json`.

---

## 🔐 Default Credentials

| Role  | Email               | Password   |
|-------|---------------------|------------|
| Admin | admin@library.com   | admin123   |

> Change these immediately in production. Admin can create member accounts from the Members page.

---

## 📡 API Reference

### Auth
| Method | Endpoint                  | Description              | Access |
|--------|---------------------------|--------------------------|--------|
| POST   | `/api/auth/login`         | Login                    | Public |
| GET    | `/api/auth/me`            | Get current user profile | Auth   |
| POST   | `/api/auth/register-member` | Create a member account | Admin  |
| PUT    | `/api/auth/change-password` | Change password         | Auth   |

### Books
| Method | Endpoint            | Description                   | Access       |
|--------|---------------------|-------------------------------|--------------|
| GET    | `/api/books/`       | List books (search, paginate) | Auth         |
| GET    | `/api/books/:id`    | Get single book               | Auth         |
| POST   | `/api/books/`       | Add a book                    | Admin        |
| PUT    | `/api/books/:id`    | Update a book                 | Admin        |
| DELETE | `/api/books/:id`    | Delete a book                 | Admin        |
| GET    | `/api/books/genres` | List all genres               | Auth         |

### Members
| Method | Endpoint              | Description             | Access            |
|--------|-----------------------|-------------------------|-------------------|
| GET    | `/api/members/`       | List members            | Admin             |
| GET    | `/api/members/:id`    | Get member profile      | Admin / Self      |
| PUT    | `/api/members/:id`    | Update member           | Admin / Self      |
| DELETE | `/api/members/:id`    | Delete member           | Admin             |

### Transactions
| Method | Endpoint                       | Description              | Access |
|--------|--------------------------------|--------------------------|--------|
| POST   | `/api/transactions/issue`      | Issue a book             | Admin  |
| PUT    | `/api/transactions/return/:id` | Return a book            | Admin  |
| GET    | `/api/transactions/`           | Transaction history      | Auth   |
| GET    | `/api/transactions/:id`        | Single transaction       | Auth   |

### Dashboard
| Method | Endpoint               | Description        | Access |
|--------|------------------------|--------------------|--------|
| GET    | `/api/dashboard/stats` | Role-based stats   | Auth   |

---

## 🔒 Security Highlights

- Passwords hashed with **Werkzeug's PBKDF2** (`generate_password_hash`)
- All routes protected with **JWT Bearer tokens** (24hr expiry)
- Role-based access enforced on every backend route
- Foreign key constraints enabled in SQLite
- Members can only access their own transaction data
- CORS restricted to `localhost:3000` in development

---

## 🧱 Database Schema

```
users
  id, name, email, password (hashed), role, phone, address,
  member_id (unique), is_active, created_at

books
  id, title, author, isbn (unique), genre, publisher, year,
  total_copies, available_copies, description, created_at

transactions
  id, book_id (FK), member_id (FK), issued_by (FK),
  issue_date, due_date, return_date, status,
  fine_amount, fine_paid, notes
```

---

## 🌱 Possible Extensions

- Email notifications for due dates / overdue reminders
- PDF generation for transaction receipts
- Book reservation / waitlist system
- Bulk CSV import for books
- Analytics charts (borrowing trends, popular genres)
- Docker deployment setup

---

## 👨‍💻 Author

Built as a full-stack portfolio project demonstrating:
- RESTful API design with Flask Blueprints
- JWT authentication with role-based access control
- Relational database design with SQLite
- React state management with Context API
- Protected routing and role-aware UI

---

## 📄 License

MIT License — free to use and modify.
