# FetchBack

A frontend and local FastAPI backend for publishing lost and found notices.

## Run locally

Create `backend/.env` first:

```env
DATABASE_URL=mysql+pymysql://fetchback_user:change_this_password@localhost:3306/fetchback
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace_with_a_long_random_password
```

Create the MySQL database and user before starting the backend:

```sql
CREATE DATABASE fetchback CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'fetchback_user'@'localhost' IDENTIFIED BY 'change_this_password';
GRANT ALL PRIVILEGES ON fetchback.* TO 'fetchback_user'@'localhost';
FLUSH PRIVILEGES;
```

Start the backend:

```powershell
cd backend
uv run uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`. The backend creates the `notice_requests` table automatically on startup.

New submissions are stored as pending notice requests and are not public. Open `http://127.0.0.1:8000/admin` and authenticate with the configured admin credentials to review, approve, or reject them. Only approved requests are returned by `/api/notices`.
