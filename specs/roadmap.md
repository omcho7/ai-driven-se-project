# IronLog Roadmap

Implementation proceeds in small phases. Each phase should deliver a usable,
reviewable increment before the next phase begins. Each phase is implemented in
one branch and delivered as one pull request.

## 1. Repository Foundation

- Establish the backend and frontend project structure.
- Add sample environment files and local run instructions.

## 2. Database and Migrations

- Configure PostgreSQL and SQLAlchemy.
- Add migration setup and the initial database connection.
- Create the initial application schema with at least five application tables,
  at least one one-to-many relationship, at least one many-to-many relationship,
  migrations, and seed data.

## 3. Authentication

- Add user registration, login, and logout.
- Use hashed passwords.
- Protect API routes and React pages so users can access only owned data.
- Build the basic authentication UI.

## 4. Training Blocks CRUD

- Add training block models and API endpoints.
- Build the basic block list and management UI.

## 5. Workout CRUD

- Add workout models and API endpoints tied to training blocks.
- Build the workout list and create/edit/delete UI.

## 6. Exercise and Set CRUD

- Add exercises and sets with their relationship to workouts.
- Provide basic exercise and set entry UI.

## 7. Workout Tags

- Add the six quick-select tags.
- Add tag selection and persisted workout tags.

## 8. Post-Workout Notes

- Add free-text workout notes.
- Include notes in workout create/edit and detail views.

## 9. Frontend Quality

- Centralize API calls in `services/api.js`.
- Complete loading, validation, and error states.
- Refine the mobile-first UI and responsive behavior.

## 10. Testing and CI

- Add focused backend and frontend unit tests.
- Configure unit tests to run on every pull request.

## 11. n8n Automation

- Add one n8n workflow connected to the application.
- Commit the n8n workflow export to the repository.
- Document configuration and a safe local or hosted run path.

## 12. Deployment Foundation

- Add Terraform infrastructure.
- Add CI/CD for testing and deployment.
- Expose and verify the health check endpoint.

## 13. RAG Ask Feature

- Index workout notes, tags, and block summaries.
- Add an ask endpoint and UI that return answers with sources.
- Verify the result through an agent and confirm that cited sources are accurate.

## 14. MCP Server

- Expose IronLog through an MCP server.
- Provide at least three tools, including at least one write tool.
- Verify MCP tools through an agent and document the connection.
- Document tool behavior and authorization expectations.

## 15. Final Polish

- Complete the README with the live URL, local setup, test commands, and MCP
  connection instructions.
- Run all checks and ensure every configured check is green.
