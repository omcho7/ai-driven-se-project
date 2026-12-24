# IronLog Tech Stack

## Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- JSON API responses
- Meaningful HTTP status codes
- CORS configured for the frontend

## Frontend

- React
- Vite
- Zustand for application state
- All API calls in `frontend/src/services/api.js`
- Loading and error states for asynchronous operations
- Clean, functional, mobile-first UI

## Database

- PostgreSQL
- Versioned database migrations
- Minimum 5 application tables, excluding RAG-only tables
- At least one one-to-many relationship and at least one many-to-many relationship
- Seed data included for repeatable local setup
- Environment-specific configuration through environment variables

## Testing and Automation

- Unit tests run in CI on every pull request
- Backend unit tests cover every implementation phase
- n8n with one workflow connected to the application
- Commit the n8n workflow export to the repository

## Deployment

- Terraform infrastructure
- CI/CD pipeline with no secrets committed to git
- CI tests every pull request
- Merges to `main` deploy through CI/CD
- Verify the live deployment by checking the health endpoint on the live URL
- Health check endpoint

## RAG

- Any course-approved RAG approach is allowed, defaulting to PostgreSQL full-text
  search or a simple hybrid approach
- Ask responses must include source citations

## Configuration and Run Instructions

- Provide sample `.env` files for backend, frontend, database, and any required
  automation or deployment configuration
- Document setup, migrations, test commands, local startup commands, and health
  check usage in the repository README
- Keep secrets out of source control

## Delivery Constraint

Do not over-engineer. Use the smallest practical implementation that satisfies
the current phase and preserve clear boundaries for later RAG and MCP work.
