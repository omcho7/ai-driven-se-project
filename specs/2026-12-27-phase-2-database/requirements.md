# Phase 2: Database and Migrations

## Scope

- Use PostgreSQL as the application database and SQLAlchemy for persistence.
- Use Alembic to create versioned, reversible schema migrations.
- Create exactly the seven core application tables:
  - `users`
  - `training_blocks`
  - `workouts`
  - `exercises`
  - `workout_sets`
  - `tags`
  - `workout_tags`
- Define primary and foreign keys for the core data relationships:
  - one user has many training blocks
  - one training block has many workouts
  - workouts and exercises are related through `workout_sets`
  - workouts and tags have a many-to-many relationship through `workout_tags`
- Provide repeatable seed data, including the six canonical workout tags:
  Good Energy, Fatigued, PR Hit, Joint Tightness, Rushed, and Sore.

## Decisions

- Store database connection configuration in environment variables; commit only
  safe sample values.
- Keep the schema limited to the seven named core tables.
- Make seed operations safe to repeat without creating duplicate canonical tags.
- Keep schema and persistence ready for later account ownership and workout
  features without implementing those application behaviors in this phase.

## Out of Scope

- Authentication logic, including registration, login, logout, and password
  verification
- CRUD API endpoints or frontend UI
- RAG-specific schema, MCP tools, and unrelated tables or features
