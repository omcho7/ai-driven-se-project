# Phase 4: Training Blocks CRUD

## Scope

- Add authenticated JSON CRUD API routes for the existing `training_blocks`
  table:
  - `POST /training-blocks`
  - `GET /training-blocks`
  - `GET /training-blocks/{id}`
  - `PUT /training-blocks/{id}`
  - `DELETE /training-blocks/{id}`
- Support the existing `name`, `start_date`, and `end_date` fields.
- Derive ownership from the authenticated user; never accept an owner ID from
  the client.
- List, get, update, and delete only the current user's training blocks.
- Add an authenticated React UI to list, create, edit, view, and delete the
  current user's training blocks.
- Keep frontend API calls in `frontend/src/services/api.js` and use Zustand for
  training-block UI state.

## Decisions

- Require the Phase 3 HttpOnly authentication cookie for every training-block
  API route and the training-block UI.
- An empty collection returns HTTP 200 with an empty JSON array.
- Create returns HTTP 201; get and update return HTTP 200; delete returns
  HTTP 204 with no response body.
- Missing authentication returns HTTP 401.
- A missing or non-owned block returns HTTP 404 for get, update, and delete.
- Use `PUT` for a full update with a required name and optional ISO date fields.
- Do not add tables or change the existing `training_blocks` schema.

## Out of Scope

- Workouts
- Exercises
- Sets
- Tags
- Workout notes
