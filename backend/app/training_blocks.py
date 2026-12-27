from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import TrainingBlock, User

router = APIRouter(prefix="/training-blocks", tags=["training blocks"])

DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


class TrainingBlockPayload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=200)
    start_date: date | None = None
    end_date: date | None = None


class TrainingBlockResponse(BaseModel):
    id: int
    name: str
    start_date: date | None
    end_date: date | None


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
            detail="Training block not found.",
        )
    return training_block


@router.post(
    "",
    response_model=TrainingBlockResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_training_block(
    payload: TrainingBlockPayload,
    user: CurrentUser,
    session: DatabaseSession,
) -> TrainingBlock:
    training_block = TrainingBlock(
        user_id=user.id,
        name=payload.name,
        start_date=payload.start_date,
        end_date=payload.end_date,
    )
    session.add(training_block)
    session.commit()
    session.refresh(training_block)
    return training_block


@router.get("", response_model=list[TrainingBlockResponse])
def list_training_blocks(
    user: CurrentUser,
    session: DatabaseSession,
) -> list[TrainingBlock]:
    return list(
        session.scalars(
            select(TrainingBlock)
            .where(TrainingBlock.user_id == user.id)
            .order_by(TrainingBlock.id)
        )
    )


@router.get("/{training_block_id}", response_model=TrainingBlockResponse)
def read_training_block(
    training_block_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> TrainingBlock:
    return get_owned_training_block(training_block_id, user, session)


@router.put("/{training_block_id}", response_model=TrainingBlockResponse)
def update_training_block(
    training_block_id: int,
    payload: TrainingBlockPayload,
    user: CurrentUser,
    session: DatabaseSession,
) -> TrainingBlock:
    training_block = get_owned_training_block(training_block_id, user, session)
    training_block.name = payload.name
    training_block.start_date = payload.start_date
    training_block.end_date = payload.end_date
    session.commit()
    session.refresh(training_block)
    return training_block


@router.delete(
    "/{training_block_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_training_block(
    training_block_id: int,
    user: CurrentUser,
    session: DatabaseSession,
) -> Response:
    training_block = get_owned_training_block(training_block_id, user, session)
    session.delete(training_block)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
