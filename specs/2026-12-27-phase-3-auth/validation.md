# Phase 3 Merge Checklist

- [ ] Backend auth unit tests pass using the command documented in the README.
- [ ] Frontend auth tests and production build pass using the commands
      documented in the README.
- [ ] Register a unique test account with `POST /auth/register`; expect **HTTP
      201**. Repeat with the same email; expect **HTTP 409**.
- [ ] Log in with valid credentials using a curl cookie jar; expect **HTTP 200**
      and an HttpOnly `Set-Cookie` header. Invalid credentials return **HTTP
      401**.
- [ ] Call `GET /auth/me` without the cookie; expect **HTTP 401**. Call it with
      the login cookie; expect **HTTP 200** and no password hash in the response.
- [ ] Call `POST /auth/logout` with the cookie; expect **HTTP 204** and a
      cleared cookie. Reuse the cookie jar for `GET /auth/me`; expect **HTTP
      401**.
- [ ] Use throwaway local credentials and keep the curl cookie jar outside the
      repository; do not commit credentials or cookies.
- [ ] Frontend smoke checks: registration and login pages load; unauthenticated
      access to the protected page redirects to login; successful login opens
      the protected page; logout returns the user to login and blocks the
      protected page.
