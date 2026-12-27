from decimal import Decimal

import pytest
from sqlalchemy import UniqueConstraint, inspect, select

from app.models import (
    Base,
    Exercise,
    Tag,
    TrainingBlock,
    User,
    Workout,
    WorkoutSet,
)

CORE_TABLE_COLUMNS = {
    "users": {"id", "email", "password_hash", "created_at"},
    "training_blocks": {"id", "user_id", "name", "start_date", "end_date"},
    "workouts": {"id", "training_block_id", "performed_at", "notes"},
    "exercises": {"id", "name"},
    "workout_sets": {
        "id",
        "workout_id",
        "exercise_id",
        "set_number",
        "reps",
        "weight",
    },
    "tags": {"id", "name"},
    "workout_tags": {"workout_id", "tag_id"},
}

CORE_PRIMARY_KEYS = {
    "users": {"id"},
    "training_blocks": {"id"},
    "workouts": {"id"},
    "exercises": {"id"},
    "workout_sets": {"id"},
    "tags": {"id"},
    "workout_tags": {"workout_id", "tag_id"},
}

CORE_FOREIGN_KEYS = {
    "training_blocks": {("user_id", "users")},
    "workouts": {("training_block_id", "training_blocks")},
    "workout_sets": {
        ("workout_id", "workouts"),
        ("exercise_id", "exercises"),
    },
    "workout_tags": {
        ("workout_id", "workouts"),
        ("tag_id", "tags"),
    },
}


def test_metadata_contains_only_the_seven_core_tables():
    assert set(Base.metadata.tables) == set(CORE_TABLE_COLUMNS)


@pytest.mark.parametrize(
    ("table_name", "expected_columns", "expected_primary_key"),
    [
        (
            table_name,
            expected_columns,
            CORE_PRIMARY_KEYS[table_name],
        )
        for table_name, expected_columns in CORE_TABLE_COLUMNS.items()
    ],
)
def test_core_table_columns_and_primary_keys(
    table_name,
    expected_columns,
    expected_primary_key,
):
    table = Base.metadata.tables[table_name]

    assert set(table.columns.keys()) == expected_columns
    assert {column.name for column in table.primary_key.columns} == expected_primary_key


@pytest.mark.parametrize(
    ("table_name", "expected_foreign_keys"),
    CORE_FOREIGN_KEYS.items(),
)
def test_core_foreign_key_relationships(table_name, expected_foreign_keys):
    table = Base.metadata.tables[table_name]
    foreign_keys = {
        (foreign_key.parent.name, foreign_key.column.table.name)
        for foreign_key in table.foreign_keys
    }

    assert foreign_keys == expected_foreign_keys


def test_workout_sets_and_workout_tags_have_expected_composite_keys():
    workout_set_constraints = Base.metadata.tables["workout_sets"].constraints
    workout_set_unique = next(
        constraint
        for constraint in workout_set_constraints
        if isinstance(constraint, UniqueConstraint)
    )
    workout_tag_key = {
        column.name
        for column in Base.metadata.tables["workout_tags"].primary_key.columns
    }

    assert {column.name for column in workout_set_unique.columns} == {
        "workout_id",
        "exercise_id",
        "set_number",
    }
    assert workout_tag_key == {"workout_id", "tag_id"}


def test_core_relationships_persist(database_session):
    user = User(email="test@example.com", password_hash="test-hash")
    block = TrainingBlock(name="Base block", user=user)
    workout = Workout(training_block=block)
    exercise = Exercise(name="Squat")
    workout_set = WorkoutSet(
        workout=workout,
        exercise=exercise,
        set_number=1,
        reps=8,
        weight=Decimal("60.00"),
    )
    tag = Tag(name="Good Energy")
    workout.tags.append(tag)
    workout.sets.append(workout_set)

    database_session.add(user)
    database_session.commit()
    database_session.expire_all()

    saved_user = database_session.scalars(select(User)).one()
    saved_workout = database_session.scalars(select(Workout)).one()
    assert saved_user.training_blocks[0].workouts[0].id == saved_workout.id
    assert saved_workout.sets[0].exercise.name == "Squat"
    assert saved_workout.tags[0].name == "Good Energy"


def test_many_to_many_relationship_uses_workout_tags():
    workout_tags = inspect(Workout).relationships["tags"].secondary

    assert workout_tags.name == "workout_tags"
    assert {
        column.name for column in workout_tags.primary_key.columns
    } == {"workout_id", "tag_id"}
