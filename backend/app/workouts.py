from datetime import datetime, timezone
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.auth import get_current_user
from app.database import get_db
from app.models import TrainingBlock, User, Workout

router = APIRouter(tags=["workouts"])

DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


class WorkoutCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    performed_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    notes: str | None = None


class WorkoutUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    performed_at: datetime
    notes: str | None = None


class WorkoutSetDetails(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    exercise_id: int
    set_number: int
    reps: int
    weight: Decimal


class WorkoutTagDetails(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class WorkoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    training_block_id: int
    performed_at: datetime
    notes: str | None
    sets: list[WorkoutSetDetails] = Field(default_factory=list)
    tags: list[WorkoutTagDetails] = Field(default_factory=list)


def get_owned_training_block(
    training_block_id: int,
    user: User,
    session: Session,
) -> TrainingBlock:
    training_block = session.scalar(
        select(TrainingBlock).where(
            TrainingBlock.id == training_block_id,
            TrainingBlock.user_id == user.id,
        )
    )
    if training_block is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found.",
        )
    return training_block


def get_owned_workout(
    training_block_id: int,
    workout_id: int,
    user: User,
    session: Session,
) -> Workout:
    workout = session.scalar(
        select(Workout)
        .join(TrainingBlock)
        .where(
            Workout.id == workout_id,
            Workout.training_block_id == training_block_id,
            TrainingBlock.user_id == user.id,
        )
        .options(selectinload(Workout.sets), selectinload(Workout.tags))
    )
    if workout is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found.",
        )
    return workout


@router.get(
    "/training-blocks/{training_block_id}/workouts",
    response_model=list[WorkoutResponse],
)
def list_workouts(
    training_block_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> list[Workout]:
    get_owned_training_block(training_block_id, user, session)
    return list(
        session.scalars(
            select(Workout)
            .options(selectinload(Workout.sets), selectinload(Workout.tags))
            .where(Workout.training_block_id == training_block_id)
            .order_by(Workout.id)
        )
    )


@router.post(
    "/training-blocks/{training_block_id}/workouts",
    response_model=WorkoutResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_workout(
    training_block_id: int,
    payload: WorkoutCreate,
    user: CurrentUser,
    session: DatabaseSession,
) -> Workout:
    get_owned_training_block(training_block_id, user, session)
    workout = Workout(
        training_block_id=training_block_id,
        performed_at=payload.performed_at,
        notes=payload.notes,
    )
    session.add(workout)
    session.commit()
    session.refresh(workout)
    return workout


@router.get(
    "/training-blocks/{training_block_id}/workouts/{workout_id}",
    response_model=WorkoutResponse,
)
def read_workout(
    training_block_id: int,
    workout_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> Workout:
    return get_owned_workout(training_block_id, workout_id, user, session)


@router.put(
    "/training-blocks/{training_block_id}/workouts/{workout_id}",
    response_model=WorkoutResponse,
)
def update_workout(
    training_block_id: int,
    workout_id: int,
    payload: WorkoutUpdate,
    user: CurrentUser,
    session: DatabaseSession,
) -> Workout:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    workout.performed_at = payload.performed_at
    workout.notes = payload.notes
    session.commit()
    session.refresh(workout)
    return workout


@router.delete(
    "/training-blocks/{training_block_id}/workouts/{workout_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_workout(
    training_block_id: int,
    workout_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> Response:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    session.delete(workout)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
