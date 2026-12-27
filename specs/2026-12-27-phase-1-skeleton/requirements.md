# Phase 1: Repository Foundation

## Scope

- Establish a minimal, runnable backend and frontend project structure for IronLog.
- Use Python, FastAPI, SQLAlchemy, and Pydantic on the backend; React, Vite, and
  Zustand on the frontend.
- Centralize frontend API calls in `frontend/src/services/api.js`.
- Include safe sample environment files and clear local setup and run instructions.
- Keep the initial UI and API scaffold small and ready for later phases.
- Provide `GET /health` returning HTTP 200 with the JSON body `{"status":"ok"}`.

## Decisions

- Use one repository structure with separate backend and frontend applications.
- Use PostgreSQL as the planned database; database schema and migrations belong
  to Phase 2.
- Keep configuration in environment variables and provide examples containing
  placeholders only.
- Provide JSON API defaults, a minimal FastAPI OpenAPI document, and frontend
  development serving so both applications can be started locally. The API
  exposes only the minimal health check in this phase.
- Defer feature behavior to its own roadmap phase.

## Out of Scope

- Database schema, application tables, migrations, and seed data
- Authentication, training blocks, workouts, exercises, sets, tags, and notes
- RAG, MCP, n8n, Terraform, CI/CD, and production deployment
- Product features beyond the runnable application scaffolds
