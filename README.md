# IronLog

IronLog is a personal strength-training tracker for managing training blocks
and logging workouts, exercises, sets, post-workout notes, and session tags.

## Prerequisites

- Python 3.12 or newer
- Node.js and npm

## Backend

In PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --env-file .env --port 8000
```

On macOS or Linux, activate the virtual environment with
`source .venv/bin/activate` and copy the sample file with `cp .env.example .env`.

## Frontend

In a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

On macOS or Linux, copy the sample file with `cp .env.example .env`.

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).
Frontend API requests use `VITE_API_URL` from `frontend/.env`; the backend
allows the origin configured by `FRONTEND_ORIGIN` in `backend/.env`.

## PostgreSQL database

Create an empty PostgreSQL database named `ironlog` using your local
PostgreSQL tools. From `backend`, copy `.env.example` to `.env` and replace
`YOUR_DB_USER` and `YOUR_DB_PASSWORD` in `DATABASE_URL` with your local
PostgreSQL credentials. The application reads `DATABASE_URL` from the process
environment or the local `.env` file.

Run the initial schema migration and seed the six canonical workout tags:

```sh
python -m alembic upgrade head
python -m app.seed
```

Migrations are stored in `backend/migrations`. Do not commit the local `.env`
file or real database credentials.

## Authentication

The authentication flow uses the existing `users` table and Argon2 password
hashes. Registration at `/register` creates an account but does not sign it in;
sign in at `/login`, then continue to the protected `/app` page. The
`POST /auth/login` endpoint sets an HttpOnly, SameSite=Lax cookie;
`POST /auth/logout` clears it. `GET /auth/me` requires a valid cookie.

The frontend sends cookies through the centralized API service. Keep
`FRONTEND_ORIGIN` set to the exact frontend origin and configure
`SESSION_SECRET` in `backend/.env`. For production, set `APP_ENV=production`
and use a strong private session secret; the auth cookie is then Secure. Never
commit the local `.env` file or a real session secret.

## Training blocks

After signing in, open **Manage training blocks** on `/app` or visit
`/app/training-blocks`. The page supports listing, creating, viewing, editing,
and deleting your training blocks. Each block has a name and optional start and
end dates. The API uses the existing `training_blocks` table and derives data
ownership from the authenticated HttpOnly cookie.

The API routes are `POST` and `GET /training-blocks`, plus
`GET`, `PUT`, and `DELETE /training-blocks/{id}`. Create returns HTTP 201; read
and update return HTTP 200; delete returns HTTP 204. Requests without
authentication return HTTP 401, and missing or non-owned block IDs return
HTTP 404.

In PowerShell, use a cookie jar outside the repository for a local check.
Replace the login placeholders with an account you registered locally:

```powershell
$testId = [guid]::NewGuid().ToString("N")
$cookieJar = Join-Path $env:TEMP "ironlog-session-$testId.txt"
$bodyFile = Join-Path $env:TEMP "ironlog-login-$testId.json"
$credentials = '{"email":"YOUR_REGISTERED_EMAIL","password":"YOUR_PASSWORD"}'
try {
    Set-Content -Path $bodyFile -Value $credentials -NoNewline -Encoding ASCII
    curl.exe -i -c $cookieJar -b $cookieJar -H "Content-Type: application/json" --data-binary "@$bodyFile" http://localhost:8000/auth/login
    curl.exe -i http://localhost:8000/training-blocks
    curl.exe -i -b $cookieJar http://localhost:8000/training-blocks
} finally {
    Remove-Item $cookieJar, $bodyFile -ErrorAction SilentlyContinue
}
```

The unauthenticated request should return HTTP 401; the authenticated list
should return HTTP 200. Keep cookie jars and real credentials out of the
repository.

## Workouts, exercises, sets, and tags

From **Manage training blocks**, open **Workouts** for a block to create,
review, edit, and delete its workouts. Each workout records its performed
date/time and optional nullable post-workout notes. Workout details let you
select an exercise from the shared catalog or add a new catalog name inline,
then add, edit, or remove sets with exercise, set number, reps, and weight.
Exercise names are shared and globally unique; the UI supports adding and
selecting names, not renaming or deleting them.

Select any of the six seeded canonical tags—Good Energy, Fatigued, PR Hit,
Joint Tightness, Rushed, and Sore—and save the selection. **Clear selection**
followed by **Save tags** removes all tags from that workout. Workout, set,
exercise, and tag API requests use the authenticated HttpOnly cookie, and
workout routes are nested under the owning training block.

### Local Phase 5 API validation (PowerShell)

Start the backend and frontend using the commands above. Use a registered
local test account. The following PowerShell script logs in, runs the main
Phase 5 API checks with IDs captured from responses, and removes its temporary
cookie jar, login body, and response file. It creates one uniquely named
shared exercise catalog entry that remains in the local database. Replace the
credential placeholders; all temporary files are kept outside the repository.

```powershell
$testId = [guid]::NewGuid().ToString("N")
$cookieJar = Join-Path $env:TEMP "ironlog-phase5-$testId.txt"
$loginFile = Join-Path $env:TEMP "ironlog-phase5-login-$testId.json"
$responseFile = Join-Path $env:TEMP "ironlog-phase5-response-$testId.json"
$baseUrl = "http://localhost:8000"
$credentials = '{"email":"YOUR_TEST_EMAIL","password":"YOUR_TEST_PASSWORD"}'

function Invoke-IronLogRequest {
    param([string]$Method, [string]$Path, [object]$Body = $null)
    $curlArgs = @("-sS", "-b", $cookieJar, "-w", "`n%{http_code}")
    if ($null -ne $Body) {
        $jsonBody = ConvertTo-Json -InputObject $Body -Compress -Depth 5
        $curlArgs += @("-H", "Content-Type: application/json", "--data-raw", $jsonBody)
    }
    if ($Method -ne "GET") { $curlArgs += @("-X", $Method) }
    $output = (& curl.exe @curlArgs "$baseUrl$Path") -join "`n"
    if ($LASTEXITCODE -ne 0) { throw "curl failed for $Method $Path" }
    $separator = $output.LastIndexOf("`n")
    $statusCode = [int]$output.Substring($separator + 1).Trim()
    $bodyText = $output.Substring(0, $separator)
    $responseBody = if ($bodyText.Trim()) { $bodyText | ConvertFrom-Json } else { $null }
    return [pscustomobject]@{ Status = $statusCode; Body = $responseBody }
}

function Assert-IronLogStatus {
    param($Response, [int]$Expected, [string]$Label)
    if ($Response.Status -ne $Expected) {
        throw "$Label expected HTTP $Expected, received HTTP $($Response.Status)"
    }
    Write-Host "$Label -> HTTP $($Response.Status)"
}

try {
    Set-Content -Path $loginFile -Value $credentials -NoNewline -Encoding ASCII
    $loginStatus = & curl.exe -sS -o $responseFile -w "%{http_code}" -c $cookieJar -b $cookieJar -H "Content-Type: application/json" --data-binary "@$loginFile" "$baseUrl/auth/login"
    if ($loginStatus -ne "200") { throw "Login expected HTTP 200, received HTTP $loginStatus" }
    Write-Host "Login -> HTTP $loginStatus"

    $unauthenticatedStatus = & curl.exe -sS -o NUL -w "%{http_code}" "$baseUrl/training-blocks"
    if ($unauthenticatedStatus -ne "401") { throw "Unauthenticated request expected HTTP 401" }
    Write-Host "Unauthenticated training blocks -> HTTP $unauthenticatedStatus"

    $block = Invoke-IronLogRequest POST "/training-blocks" @{ name = "Phase 5 $testId" }
    Assert-IronLogStatus $block 201 "Create training block"
    $blockId = $block.Body.id
    $workoutsPath = "/training-blocks/$blockId/workouts"
    $unauthenticatedWorkoutStatus = & curl.exe -sS -o NUL -w "%{http_code}" "$baseUrl$workoutsPath"
    if ($unauthenticatedWorkoutStatus -ne "401") { throw "Unauthenticated workout request expected HTTP 401" }
    Write-Host "Unauthenticated workout list -> HTTP $unauthenticatedWorkoutStatus"

    $createdWorkout = Invoke-IronLogRequest POST $workoutsPath @{
        performed_at = "2026-12-28T19:00:00Z"
        notes = $null
    }
    Assert-IronLogStatus $createdWorkout 201 "Create workout"
    $workoutId = $createdWorkout.Body.id
    if ($null -ne $createdWorkout.Body.notes) { throw "Expected nullable notes to be null" }
    Assert-IronLogStatus (Invoke-IronLogRequest GET $workoutsPath) 200 "List workouts"
    $workoutPath = "$workoutsPath/$workoutId"
    Assert-IronLogStatus (Invoke-IronLogRequest GET $workoutPath) 200 "Get workout"
    Assert-IronLogStatus (Invoke-IronLogRequest PUT $workoutPath @{
        performed_at = "2026-12-28T20:00:00Z"
        notes = "Phase 5 smoke test"
    }) 200 "Update workout"

    $exercisePath = "/exercises"
    $exercises = Invoke-IronLogRequest GET $exercisePath
    Assert-IronLogStatus $exercises 200 "List exercises"
    $exerciseBody = @{ name = "Phase 5 $testId" }
    $createdExercise = Invoke-IronLogRequest POST $exercisePath $exerciseBody
    Assert-IronLogStatus $createdExercise 201 "Create exercise"
    $exerciseId = $createdExercise.Body.id
    Assert-IronLogStatus (Invoke-IronLogRequest POST $exercisePath $exerciseBody) 409 "Duplicate exercise"

    $setsPath = "$workoutPath/sets"
    $setBody = @{ exercise_id = $exerciseId; set_number = 1; reps = 5; weight = 50 }
    $createdSet = Invoke-IronLogRequest POST $setsPath $setBody
    Assert-IronLogStatus $createdSet 201 "Create set"
    $setId = $createdSet.Body.id
    Assert-IronLogStatus (Invoke-IronLogRequest GET $setsPath) 200 "List sets"
    Assert-IronLogStatus (Invoke-IronLogRequest POST $setsPath $setBody) 409 "Duplicate set"
    $invalidSet = @{ exercise_id = $exerciseId; set_number = 2; reps = 0; weight = 50 }
    Assert-IronLogStatus (Invoke-IronLogRequest POST $setsPath $invalidSet) 422 "Invalid set"
    Assert-IronLogStatus (Invoke-IronLogRequest PUT "$setsPath/$setId" @{
        exercise_id = $exerciseId; set_number = 1; reps = 6; weight = 50
    }) 200 "Update set"

    $tags = Invoke-IronLogRequest GET "/tags"
    Assert-IronLogStatus $tags 200 "List tags"
    if (@($tags.Body).Count -ne 6) { throw "Expected exactly six canonical tags" }
    foreach ($expectedName in @("Good Energy", "Fatigued", "PR Hit", "Joint Tightness", "Rushed", "Sore")) {
        if ($tags.Body.name -notcontains $expectedName) { throw "Missing canonical tag: $expectedName" }
    }
    $selectedTagIds = @($tags.Body | Where-Object { $_.name -in @("Good Energy", "PR Hit") } | ForEach-Object { $_.id })
    $assignedTags = Invoke-IronLogRequest PUT "$workoutPath/tags" @{ tag_ids = $selectedTagIds }
    Assert-IronLogStatus $assignedTags 200 "Assign tags"
    if (@($assignedTags.Body.tags).Count -ne $selectedTagIds.Count) { throw "Assigned tags were not returned on workout detail" }
    $clearedTags = Invoke-IronLogRequest PUT "$workoutPath/tags" @{ tag_ids = @() }
    Assert-IronLogStatus $clearedTags 200 "Clear tags"
    if (@($clearedTags.Body.tags).Count -ne 0) { throw "Workout tags were not cleared" }

    Assert-IronLogStatus (Invoke-IronLogRequest DELETE "$setsPath/$setId") 204 "Delete set"
    Assert-IronLogStatus (Invoke-IronLogRequest DELETE $workoutPath) 204 "Delete workout"
    Assert-IronLogStatus (Invoke-IronLogRequest DELETE "/training-blocks/$blockId") 204 "Delete training block"
} finally {
    Remove-Item $cookieJar, $loginFile, $responseFile -ErrorAction SilentlyContinue
}
```

To check cross-user isolation, repeat with a second test account and a separate
cookie jar under `$env:TEMP`; requests for the first user's block/workout should
return HTTP 404. Never use real credentials or store cookie jars in the
repository.

## Health check

With the backend running, `GET http://localhost:8000/health` returns HTTP 200
with `{"status":"ok"}`. Verify it with:

```sh
curl -i http://localhost:8000/health
```

## Tests

From `backend`, activate the project virtual environment, install development
dependencies, and run the backend unit tests:

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
python -m pytest
```

From `frontend`, run frontend tests and verify the production build:

```powershell
Set-Location frontend
npm test
npm run build
```

Do not commit `.env` files or put secrets in sample environment files.