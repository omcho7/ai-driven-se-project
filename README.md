# IronLog

IronLog is a personal strength-training tracker. This repository currently
contains the Phase 1 backend and frontend scaffolds.

## Prerequisites

- Python 3.12 or newer
- Node.js and npm

## Backend

In PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --env-file .env --port 8000
```

On macOS or Linux, activate the virtual environment with
`source .venv/bin/activate` and copy the sample file with `cp .env.example .env`.

## Frontend

In a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

On macOS or Linux, copy the sample file with `cp .env.example .env`.

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).
Frontend API requests use `VITE_API_URL` from `frontend/.env`; the backend
allows the origin configured by `FRONTEND_ORIGIN` in `backend/.env`.

## PostgreSQL database

Create an empty PostgreSQL database named `ironlog` using your local
PostgreSQL tools. From `backend`, copy `.env.example` to `.env` and replace
`YOUR_DB_USER` and `YOUR_DB_PASSWORD` in `DATABASE_URL` with your local
PostgreSQL credentials. The application reads `DATABASE_URL` from the process
environment or the local `.env` file.

Run the initial schema migration and seed the six canonical workout tags:

```sh
python -m alembic upgrade head
python -m app.seed
```

Migrations are stored in `backend/migrations`. Do not commit the local `.env`
file or real database credentials.

## Authentication

The authentication flow uses the existing `users` table and Argon2 password
hashes. Registration at `/register` creates an account but does not sign it in;
sign in at `/login`, then continue to the protected `/app` page. The
`POST /auth/login` endpoint sets an HttpOnly, SameSite=Lax cookie;
`POST /auth/logout` clears it. `GET /auth/me` requires a valid cookie.

The frontend sends cookies through the centralized API service. Keep
`FRONTEND_ORIGIN` set to the exact frontend origin and configure
`SESSION_SECRET` in `backend/.env`. For production, set `APP_ENV=production`
and use a strong private session secret; the auth cookie is then Secure. Never
commit the local `.env` file or a real session secret.

## Training blocks

After signing in, open **Manage training blocks** on `/app` or visit
`/app/training-blocks`. The page supports listing, creating, viewing, editing,
and deleting your training blocks. Each block has a name and optional start and
end dates. The API uses the existing `training_blocks` table and derives data
ownership from the authenticated HttpOnly cookie.

The API routes are `POST` and `GET /training-blocks`, plus
`GET`, `PUT`, and `DELETE /training-blocks/{id}`. Create returns HTTP 201; read
and update return HTTP 200; delete returns HTTP 204. Requests without
authentication return HTTP 401, and missing or non-owned block IDs return
HTTP 404.

In PowerShell, use a cookie jar outside the repository for a local check.
Replace the login placeholders with an account you registered locally:

```powershell
$testId = [guid]::NewGuid().ToString("N")
$cookieJar = Join-Path $env:TEMP "ironlog-session-$testId.txt"
$bodyFile = Join-Path $env:TEMP "ironlog-login-$testId.json"
$credentials = '{"email":"YOUR_REGISTERED_EMAIL","password":"YOUR_PASSWORD"}'
try {
    Set-Content -Path $bodyFile -Value $credentials -NoNewline -Encoding ASCII
    curl.exe -i -c $cookieJar -b $cookieJar -H "Content-Type: application/json" --data-binary "@$bodyFile" http://localhost:8000/auth/login
    curl.exe -i http://localhost:8000/training-blocks
    curl.exe -i -b $cookieJar http://localhost:8000/training-blocks
} finally {
    Remove-Item $cookieJar, $bodyFile -ErrorAction SilentlyContinue
}
```

The unauthenticated request should return HTTP 401; the authenticated list
should return HTTP 200. Keep cookie jars and real credentials out of the
repository.

## Health check

With the backend running, `GET http://localhost:8000/health` returns HTTP 200
with `{"status":"ok"}`. Verify it with:

```sh
curl -i http://localhost:8000/health
```

## Tests

From `backend`, install development dependencies and run the backend unit tests:

```sh
python -m pip install -r requirements-dev.txt
python -m pytest
```

From `frontend`, run frontend tests and verify the production build:

```sh
npm test
npm run build
```

Do not commit `.env` files or put secrets in sample environment files.