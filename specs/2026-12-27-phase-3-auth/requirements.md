# Phase 3: Authentication

## Scope

- Implement account registration, login, and logout using the existing `users`
  table.
- Hash passwords with a password-hashing library; never store or return plaintext
  passwords or password hashes.
- Use an HttpOnly authentication cookie:
  - login sets the cookie
  - logout clears it
  - configure `SameSite=Lax` and use `Secure` in production
- Protect the current-user API route and authenticated React page; unauthenticated
  users must be redirected to login or receive HTTP 401 from protected APIs.
- Provide registration and login pages, a minimal protected home page, and a
  logout action.
- Keep frontend API requests in `frontend/src/services/api.js` and auth state in
  Zustand.

## Decisions

- `POST /auth/register` creates an account and returns HTTP 201; registration
  does not implicitly log the user in.
- `POST /auth/login` returns HTTP 200 and sets the HttpOnly cookie.
- `GET /auth/me` is the protected current-user endpoint. It returns HTTP 200
  without exposing the password hash, or HTTP 401 without a valid cookie.
- `POST /auth/logout` returns HTTP 204 and expires the cookie; a following
  request to `/auth/me` returns HTTP 401.
- Duplicate email registration returns HTTP 409; invalid credentials return
  HTTP 401.
- Configure credentialed CORS for the frontend origin so browser requests can
  send the authentication cookie.

## Out of Scope

- Training block or workout CRUD
- OAuth or third-party identity providers
- Password reset emails
- Other CRUD API routes or UI beyond the minimal protected home page
