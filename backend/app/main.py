import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.auth import router as auth_router
from app.exercises import router as exercises_router
from app.training_blocks import router as training_blocks_router
from app.workouts import router as workouts_router
from app.workout_tags import router as workout_tags_router
from app.workout_sets import router as workout_sets_router

app_environment = os.getenv("APP_ENV", "development").lower()
session_secret = os.getenv("SESSION_SECRET")
if not session_secret:
    if app_environment == "production":
        raise RuntimeError("SESSION_SECRET must be configured in production.")
    session_secret = "local-development-secret-not-for-production"

app = FastAPI(title="IronLog API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(
    SessionMiddleware,
    secret_key=session_secret,
    same_site="lax",
    https_only=app_environment == "production",
)
app.include_router(auth_router)
app.include_router(training_blocks_router)
app.include_router(workouts_router)
app.include_router(exercises_router)
app.include_router(workout_sets_router)
app.include_router(workout_tags_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
