# Phase 5 Plan

Each numbered task group is delivered in one commit on the Phase 5 branch.

1. **Workout API and notes**
   - Add authenticated nested workout CRUD routes and request/response schemas.
   - Enforce training-block ownership and support `performed_at` and notes.
   - Add focused backend tests for CRUD, status codes, and cross-user access.

2. **Exercise catalog and set API**
   - Add authenticated exercise list/create routes for the shared catalog.
   - Add nested workout-set CRUD routes with existing field constraints.
   - Add backend tests for catalog conflicts, set validation, and nested
     ownership.

3. **Canonical workout tags**
   - Add authenticated read-only tag listing and nested workout tag replacement.
   - Restrict assignments to the six canonical seeded tags.
   - Add backend tests for tag listing, assignment, clearing, and ownership.

4. **React workout logging UI**
   - Add protected workout list, detail, create, and edit flows within training
     blocks.
   - Add exercise selection/creation, set entry/edit/removal, notes, and
     canonical tag selection.
   - Route requests through `services/api.js` and store workflow state in
     Zustand.

5. **Frontend tests and instructions**
   - Add focused UI/API tests for protected workout and nested logging flows.
   - Document the Phase 5 workflows and validation commands in the README.
