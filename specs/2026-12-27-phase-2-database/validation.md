# Phase 2 Merge Checklist

- [ ] On an empty PostgreSQL database, `alembic upgrade head` succeeds.
- [ ] `alembic downgrade base` succeeds; re-running `alembic upgrade head`
      recreates the schema successfully.
- [ ] Running the seed command repeatedly is safe and leaves exactly one row
      for each canonical workout tag.
- [ ] PostgreSQL contains the seven expected core tables:
      `users`, `training_blocks`, `workouts`, `exercises`, `workout_sets`,
      `tags`, and `workout_tags`; no extra application tables were added.
- [ ] Verify foreign keys for user-to-training-block, training-block-to-workout,
      and workout/exercise-to-workout-set relationships.
- [ ] Verify the workout-to-tag many-to-many relationship through
      `workout_tags`, including uniqueness of each workout/tag pair.
- [ ] Backend unit tests pass using the command documented in the README.
