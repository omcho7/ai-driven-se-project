# Phase 2 Plan

Each numbered task group is delivered in one commit on the Phase 2 branch.

1. **PostgreSQL configuration and SQLAlchemy models**
   - Configure the database connection through environment variables.
   - Define the seven core tables and their primary/foreign key relationships.

2. **Alembic migration**
   - Configure Alembic to use the SQLAlchemy model metadata.
   - Add the initial migration for the seven core tables and verify it can be
     applied and reverted.

3. **Seed data**
   - Add repeatable seed data for the canonical workout tags.
   - Document the local database, migration, and seed commands in the README.

4. **Database verification**
   - Add focused backend unit tests for the schema and seed behavior.
   - Verify table and relationship definitions against PostgreSQL.
