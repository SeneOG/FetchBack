# FetchBack

FetchBack is a lost-and-found frontend backed by PHP and MySQL.

## Run locally

1. Create the `fetchback` database and `notices` table with [`backend/database_setup.sql`](backend/database_setup.sql).
2. Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and replace the placeholder values:

```dotenv
FETCHBACK_DB_HOST=127.0.0.1
FETCHBACK_DB_USER=root
FETCHBACK_DB_PASSWORD=your-mysql-password
FETCHBACK_DB_NAME=fetchback
FETCHBACK_ADMIN_USER=admin
FETCHBACK_ADMIN_PASSWORD=choose-a-long-admin-password
```

3. From the repository root, start PHP's local server:

```powershell
php -S 127.0.0.1:8090
```

Open `http://127.0.0.1:8090/frontend/`. The frontend calls `backend/api/notices.php` for GET and POST operations.

Open `http://127.0.0.1:8090/backend/admin.php` to review pending requests. Use **Accept notice** to publish a request, **Mark resolved** to resolve a published notice, and **Remove resolved** to delete it permanently. The admin page uses the configured HTTP Basic Authentication credentials.

If the API is hosted elsewhere, set `window.FETCHBACK_API_URL` before loading `frontend/script.js`.

The local `backend/.env` file is ignored by Git. Do not commit real database or admin passwords.
