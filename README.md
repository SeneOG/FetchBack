<div align="center">
  <img src="frontend/assets/fetchback-logo.svg" alt="FetchBack" width="360">

  <h1>Find it. Fetch it. Bring it back.</h1>
  <p>A community-powered lost & found board for turning “has anyone seen this?” into “it’s back home.”</p>

  <p>
    <a href="https://github.com/SeneOG/FetchBack"><img src="https://img.shields.io/badge/status-prototype-2563EB?style=for-the-badge" alt="Prototype"></a>
    <img src="https://img.shields.io/badge/frontend-Vanilla%20JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111827" alt="Vanilla JavaScript">
    <img src="https://img.shields.io/badge/backend-PHP-777BB4?style=for-the-badge&logo=php&logoColor=white" alt="PHP">
    <img src="https://img.shields.io/badge/database-MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL">
  </p>
</div>

## What is FetchBack?

FetchBack gives a neighbourhood, campus, or community one shared place to:

- browse a combined dashboard of lost and found notices;
- search by item, category, or location;
- publish a lost or found notice with an optional image;
- review submissions before they go public; and
- mark returned items as resolved.

> **Prototype note:** notices are submitted to the PHP API and stored in MySQL. The browser also keeps a local fallback copy so the frontend remains useful when the API is unavailable.

## The stack, at a glance

| Layer | Technologies | Role |
| --- | --- | --- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+) | Responsive dashboard, forums, filters, forms, dialogs, and notice details |
| **Backend** | PHP 8+, MySQLi, environment configuration | JSON API, validation, notice persistence, and admin actions |
| **Local tooling** | PHP built-in server, MySQL | Lightweight local development with no frontend build step |

## How it fits together

```text
┌──────────────────────┐       JSON GET / POST       ┌──────────────────────┐
│  frontend/           │ ◄─────────────────────────► │  backend/api/        │
│  HTML + CSS + JS     │                             │  notices.php        │
└──────────┬───────────┘                             └──────────┬───────────┘
           │                                                   │
           │ browser fallback                                  │ MySQLi
           ▼                                                   ▼
     localStorage                                      ┌────────────────┐
                                                      │   MySQL         │
                                                      │ notices +       │
                                                      │ notice_requests │
                                                      └────────────────┘
```

The admin console at [`backend/admin.php`](backend/admin.php) protects the moderation path with HTTP Basic Authentication. From there, an administrator can accept pending requests, mark published notices as resolved, or permanently remove resolved notices:

`submitted → reviewed → published → resolved`

## Run it locally

### 1. Prepare the database

Run [`backend/database_setup.sql`](backend/database_setup.sql) in MySQL. It creates the `fetchback` database plus the `notices` and `notice_requests` tables.

### 2. Configure the PHP backend

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and replace the placeholders:

```dotenv
FETCHBACK_DB_HOST=127.0.0.1
FETCHBACK_DB_USER=root
FETCHBACK_DB_PASSWORD=your-mysql-password
FETCHBACK_DB_NAME=fetchback
FETCHBACK_ADMIN_USER=admin
FETCHBACK_ADMIN_PASSWORD=choose-a-long-admin-password
```

### 3. Start the server

From the repository root:

```powershell
php -S 127.0.0.1:8090
```

Then open:

- **App:** <http://127.0.0.1:8090/frontend/>
- **Admin console:** <http://127.0.0.1:8090/backend/admin.php>

The frontend talks to [`backend/api/notices.php`](backend/api/notices.php). If the API lives elsewhere, define `window.FETCHBACK_API_URL` before loading `frontend/script.js`.

## Frontend routes

| Route | Purpose |
| --- | --- |
| `/` | Combined notice dashboard |
| `/lost` | Lost items forum |
| `/found` | Found items forum |
| `/notices/:id` | Full notice details |

## Project map

```text
frontend/
├── index.html              # App shell and navigation
├── script.js               # Routing, rendering, filters, and API calls
├── styles.css              # Responsive design system
└── assets/fetchback-logo.svg

backend/
├── api/notices.php         # Public GET/POST notice API
├── api/admin.php           # Authenticated moderation API
├── admin.php               # Moderation dashboard
├── config/                 # Database connection and environment loading
└── database_setup.sql      # MySQL schema
```

## A few good defaults

- User-submitted text is escaped before it is rendered.
- Images are limited to JPEG, PNG, or WebP files under 2 MB.
- Secrets belong in `backend/.env`, never in Git.
- Contact and admin functionality should be treated as prototype behavior until a production backend is deployed.

## License

No license has been declared yet.
