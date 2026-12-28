# Phase 5 Merge Checklist

- [ ] Backend unit tests pass using the command documented in the README.
- [ ] Frontend tests and production build pass using the commands documented in
      the README.
- [ ] Use an authenticated curl cookie jar outside the repository. Create a
      training block, then create a nested workout; expect HTTP 201.
- [ ] List and get the workout within its training block; expect HTTP 200 and
      verify `performed_at` and notes are returned.
- [ ] Update workout time/notes and verify HTTP 200; delete the workout and
      expect HTTP 204.
- [ ] List exercises and expect HTTP 200; add a new exercise name and expect
      HTTP 201; adding the same globally unique name returns HTTP 409.
- [ ] Add a set to the nested workout and expect HTTP 201; list and update sets
      with HTTP 200; delete a set with HTTP 204. Invalid reps, set number, or
      weight return HTTP 422, and a duplicate workout/exercise/set-number
      returns HTTP 409.
- [ ] List tags and verify the six canonical names. Assign tags to the workout
      with the nested tag route and expect HTTP 200; verify them on workout
      detail, then replace with an empty list and verify the tags are cleared.
- [ ] Without an authentication cookie, workout, exercise, set, and tag
      requests return HTTP 401.
- [ ] With a second user's cookie jar, attempts to get or delete the first
      user's workout, access its sets, or assign its tags each return HTTP 404;
      the second user's workout and set lists do not reveal the first user's
      data.
- [ ] Keep test credentials and curl cookie jars outside the repository; do not
      use real secrets.
- [ ] Frontend smoke check: an unauthenticated visitor cannot open workout
      pages; an authenticated user can create/view/edit/delete a workout and
      its sets, add/select exercises, edit notes, and assign/clear tags only
      within their own training blocks.
