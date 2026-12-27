# Phase 4 Merge Checklist

- [ ] Backend unit tests pass using the command documented in the README.
- [ ] Frontend tests and production build pass using the commands documented in
      the README.
- [ ] With an authenticated curl cookie jar, `POST /training-blocks` creates a
      block and returns HTTP 201.
- [ ] `GET /training-blocks` returns HTTP 200 and only the authenticated user's
      blocks; `GET /training-blocks/{id}` returns HTTP 200 for an owned block.
- [ ] `PUT /training-blocks/{id}` updates an owned block and returns HTTP 200.
- [ ] `DELETE /training-blocks/{id}` deletes an owned block and returns HTTP
      204; a subsequent get returns HTTP 404.
- [ ] Requests without a valid cookie return HTTP 401 for list and create.
- [ ] Using a second user's cookie jar, get, update, and delete of the first
      user's block each return HTTP 404; the second user's list does not include
      that block.
- [ ] Keep test credentials and curl cookie jars outside the repository.
- [ ] Frontend smoke check: an unauthenticated visitor is redirected to login;
      an authenticated user can list, create, edit, view, and delete only their
      own training blocks.
