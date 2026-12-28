from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Exercise, User, Workout, WorkoutSet
from app.workouts import get_owned_workout

router = APIRouter(tags=["workout sets"])

DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


class WorkoutSetPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    exercise_id: int = Field(gt=0)
    set_number: int = Field(gt=0)
    reps: int = Field(gt=0)
    weight: Decimal = Field(ge=0, max_digits=8, decimal_places=2)


class WorkoutSetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    workout_id: int
    exercise_id: int
    set_number: int
    reps: int
    weight: Decimal


def get_workout_set(
    workout: Workout,
    set_id: int,
    session: Session,
) -> WorkoutSet:
    workout_set = session.scalar(
        select(WorkoutSet).where(
            WorkoutSet.id == set_id,
            WorkoutSet.workout_id == workout.id,
        )
    )
    if workout_set is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workout set not found.",
        )
    return workout_set


def require_exercise(exercise_id: int, session: Session) -> None:
    if session.get(Exercise, exercise_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exercise not found.",
        )


def commit_workout_set(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError as error:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A set with this exercise and set number already exists.",
        ) from error


@router.get(
    "/training-blocks/{training_block_id}/workouts/{workout_id}/sets",
    response_model=list[WorkoutSetResponse],
)
def list_workout_sets(
    training_block_id: int,
    workout_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> list[WorkoutSet]:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    return list(
        session.scalars(
            select(WorkoutSet)
            .where(WorkoutSet.workout_id == workout.id)
            .order_by(WorkoutSet.exercise_id, WorkoutSet.set_number)
        )
    )


@router.post(
    "/training-blocks/{training_block_id}/workouts/{workout_id}/sets",
    response_model=WorkoutSetResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_workout_set(
    training_block_id: int,
    workout_id: int,
    payload: WorkoutSetPayload,
    user: CurrentUser,
    session: DatabaseSession,
) -> WorkoutSet:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    require_exercise(payload.exercise_id, session)
    workout_set = WorkoutSet(
        workout_id=workout.id,
        exercise_id=payload.exercise_id,
        set_number=payload.set_number,
        reps=payload.reps,
        weight=payload.weight,
    )
    session.add(workout_set)
    commit_workout_set(session)
    session.refresh(workout_set)
    return workout_set


@router.put(
    "/training-blocks/{training_block_id}/workouts/{workout_id}/sets/{set_id}",
    response_model=WorkoutSetResponse,
)
def update_workout_set(
    training_block_id: int,
    workout_id: int,
    set_id: int,
    payload: WorkoutSetPayload,
    user: CurrentUser,
    session: DatabaseSession,
) -> WorkoutSet:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    workout_set = get_workout_set(workout, set_id, session)
    require_exercise(payload.exercise_id, session)
    workout_set.exercise_id = payload.exercise_id
    workout_set.set_number = payload.set_number
    workout_set.reps = payload.reps
    workout_set.weight = payload.weight
    commit_workout_set(session)
    session.refresh(workout_set)
    return workout_set


@router.delete(
    "/training-blocks/{training_block_id}/workouts/{workout_id}/sets/{set_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_workout_set(
    training_block_id: int,
    workout_id: int,
    set_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> Response:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    workout_set = get_workout_set(workout, set_id, session)
    session.delete(workout_set)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
