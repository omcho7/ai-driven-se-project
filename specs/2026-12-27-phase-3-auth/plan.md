# Phase 3 Plan

Each numbered task group is delivered in one commit on the Phase 3 branch.

1. **Password and cookie foundations**
   - Add password hashing and verification using an established password
     hashing library.
   - Configure the HttpOnly auth cookie and credentialed frontend CORS without
     adding an authentication database table.

2. **Authentication API**
   - Add registration, login, logout, and protected current-user endpoints.
   - Return the documented HTTP status codes and never expose password hashes.

3. **React authentication flow**
   - Add registration and login pages plus a minimal protected home page.
   - Store auth state in Zustand, route API calls through `services/api.js`, and
     handle cookie-backed login, logout, and unauthenticated redirects.

4. **Tests and instructions**
   - Add focused backend and frontend auth tests.
   - Document local auth setup and validation commands in the README.
