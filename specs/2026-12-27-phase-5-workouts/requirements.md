# Phase 5: Workouts, Exercises, Sets & Tags

## Scope

- Use the existing `workouts`, `exercises`, `workout_sets`, `tags`, and
  `workout_tags` tables, with workouts nested under existing training blocks.
- Add authenticated JSON API and React UI workflows to:
  - Create, list, view, update, and delete workouts in a user's training block.
  - Record and update each workout's `performed_at` and post-workout `notes`.
  - Create and select exercises from the shared exercise catalog.
  - Create, list, update, and delete sets for a workout.
  - View and assign the six canonical workout tags.
- Keep all frontend API calls in `frontend/src/services/api.js` and store
  workout-entry state in Zustand.
- Include loading, empty, validation, and error feedback in the UI.

## Decisions

- Do not add tables, columns, or migrations; all data uses the existing schema.
- Require the Phase 3 HttpOnly authentication cookie on all new API routes and
  protect workout UI pages.
- Scope workouts to the authenticated user's training block. Verify ownership
  through the training block for every nested workout, set, and tag operation.
- Return HTTP 404 for missing or non-owned nested resources so their existence
  is not disclosed.
- Treat `exercises` as a shared catalog because the existing table has globally
  unique names and no owner column. Authenticated users can list exercises and
  add a name while logging a workout; this phase does not rename or delete
  catalog entries.
- Provide `GET /tags` as a read-only catalog of the six seeded canonical tags:
  Good Energy, Fatigued, PR Hit, Joint Tightness, Rushed, and Sore.
- Replace a workout's selected tags through
  `PUT /training-blocks/{training_block_id}/workouts/{workout_id}/tags` with a
  list of canonical tag IDs; an empty list clears the selection.
- Include a workout's selected tags and sets in its detail response; manage sets
  through the nested set routes.
- Use the existing set fields `exercise_id`, `set_number`, `reps`, and `weight`.
- Use nested routes for workout and set operations:
  - `GET` and `POST /training-blocks/{training_block_id}/workouts`
  - `GET`, `PUT`, and `DELETE
    /training-blocks/{training_block_id}/workouts/{workout_id}`
  - `GET` and `POST
    /training-blocks/{training_block_id}/workouts/{workout_id}/sets`
  - `PUT` and `DELETE
    /training-blocks/{training_block_id}/workouts/{workout_id}/sets/{set_id}`
  - `GET` and `POST /exercises`
  - `GET /tags`
- Create operations return HTTP 201; reads and updates return HTTP 200; deletes
  return HTTP 204 with no body. Unauthenticated requests return HTTP 401.
- Preserve existing set constraints: set number and reps must be positive,
  weight must be nonnegative, and set number is unique per workout and exercise.
  Return HTTP 409 for duplicate exercise names or duplicate set numbers for the
  same exercise and workout.
- A new workout's `performed_at` defaults to the current time when omitted;
  `notes` are optional and nullable.

## Out of Scope

- n8n automation
- MCP server or tools
- RAG indexing, retrieval, or ask feature
- Per-user exercise catalogs or exercise rename/delete operations
- Schema changes, new tables, and migrations
