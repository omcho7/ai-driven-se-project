# Phase 4 Plan

Each numbered task group is delivered in one commit on the Phase 4 branch.

1. **Training-block API**
   - Add Pydantic request/response schemas and authenticated CRUD endpoints.
   - Apply current-user ownership to create, list, get, update, and delete.

2. **Backend tests**
   - Add focused tests for CRUD behavior, status codes, and cross-user isolation.
   - Verify unauthenticated requests receive HTTP 401 and non-owned IDs receive
     HTTP 404.

3. **React training-block UI**
   - Add the authenticated list, create, edit, detail, and delete workflows.
   - Store training-block state in Zustand and route all requests through
     `services/api.js`.
   - Include loading, empty, and error states.

4. **Frontend tests and instructions**
   - Add focused UI tests for authenticated CRUD flows and access protection.
   - Document local usage and validation commands in the README.
