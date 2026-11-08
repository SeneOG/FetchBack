# FetchBack

A frontend and local FastAPI backend for publishing lost and found notices.

## Run locally

Start the backend from the repository root:

```powershell
cd backend
uv run uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`. Notice submissions are validated by the API and saved to `backend/data/notices.json`. That file is intentionally ignored by Git because it contains local user data.
