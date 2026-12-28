from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Tag, User, Workout
from app.seed import CANONICAL_TAGS
from app.workouts import WorkoutResponse, get_owned_workout

router = APIRouter(tags=["workout tags"])

DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
PositiveTagId = Annotated[int, Field(gt=0)]


class TagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class WorkoutTagReplacement(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tag_ids: list[PositiveTagId]


@router.get("/tags", response_model=list[TagResponse])
def list_tags(
    user: CurrentUser,
    session: DatabaseSession,
) -> list[Tag]:
    tags_by_name = {
        tag.name: tag
        for tag in session.scalars(
            select(Tag).where(Tag.name.in_(CANONICAL_TAGS))
        )
    }
    return [tags_by_name[name] for name in CANONICAL_TAGS if name in tags_by_name]


@router.put(
    "/training-blocks/{training_block_id}/workouts/{workout_id}/tags",
    response_model=WorkoutResponse,
)
def replace_workout_tags(
    training_block_id: int,
    workout_id: int,
    payload: WorkoutTagReplacement,
    user: CurrentUser,
    session: DatabaseSession,
) -> Workout:
    workout = get_owned_workout(training_block_id, workout_id, user, session)
    tags = list(
        session.scalars(
            select(Tag).where(
                Tag.id.in_(payload.tag_ids),
                Tag.name.in_(CANONICAL_TAGS),
            )
        )
    ) if payload.tag_ids else []
    if len(tags) != len(payload.tag_ids):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Only unique canonical workout tag IDs may be assigned.",
        )

    workout.tags = tags
    session.commit()
    return get_owned_workout(training_block_id, workout_id, user, session)
