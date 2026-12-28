from datetime import datetime, timezone
from secrets import token_urlsafe
from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app


def create_account(client: TestClient) -> None:
    email = f"workouts-{uuid4().hex}@example.com"
    password = token_urlsafe(24)
    registration = client.post(
        "/auth/register",
        json={"email": email, "password": password},
    )
    assert registration.status_code == 201

    login = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200


def create_training_block(client: TestClient, name: str) -> int:
    response = client.post("/training-blocks", json={"name": name})
    assert response.status_code == 201
    return response.json()["id"]


def workout_url(training_block_id: int, workout_id: int | None = None) -> str:
    path = f"/training-blocks/{training_block_id}/workouts"
    return path if workout_id is None else f"{path}/{workout_id}"


def test_workout_routes_require_authentication(auth_client):
    client, _ = auth_client
    workout = {"performed_at": "2026-12-28T10:00:00Z", "notes": "Session"}

    assert client.get(workout_url(1)).status_code == 401
    assert client.post(workout_url(1), json={}).status_code == 401
    assert client.get(workout_url(1, 1)).status_code == 401
    assert client.put(workout_url(1, 1), json=workout).status_code == 401
    assert client.delete(workout_url(1, 1)).status_code == 401


def test_workout_crud_defaults_and_nullable_notes(auth_client):
    client, _ = auth_client
    create_account(client)
    training_block_id = create_training_block(client, "Workout block")
    missing_block_url = workout_url(999)

    assert client.get(missing_block_url).status_code == 404
    assert client.post(missing_block_url, json={}).status_code == 404

    before_create = datetime.now(timezone.utc)
    created = client.post(workout_url(training_block_id), json={})
    after_create = datetime.now(timezone.utc)

    assert created.status_code == 201
    workout = created.json()
    assert workout["training_block_id"] == training_block_id
    assert workout["notes"] is None
    assert workout["sets"] == []
    assert workout["tags"] == []
    performed_at = datetime.fromisoformat(
        workout["performed_at"].replace("Z", "+00:00")
    )
    if performed_at.tzinfo is None:
        performed_at = performed_at.replace(tzinfo=timezone.utc)
    assert before_create <= performed_at <= after_create

    workout_id = workout["id"]
    collection = client.get(workout_url(training_block_id))
    assert collection.status_code == 200
    assert collection.json() == [workout]

    details = client.get(workout_url(training_block_id, workout_id))
    assert details.status_code == 200
    assert details.json() == workout

    updated = client.put(
        workout_url(training_block_id, workout_id),
        json={
            "performed_at": "2026-12-28T12:30:00Z",
            "notes": "Felt strong.",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["notes"] == "Felt strong."
    assert updated.json()["performed_at"].startswith("2026-12-28T12:30:00")

    cleared_notes = client.put(
        workout_url(training_block_id, workout_id),
        json={
            "performed_at": "2026-12-28T12:30:00Z",
            "notes": None,
        },
    )
    assert cleared_notes.status_code == 200
    assert cleared_notes.json()["notes"] is None

    deleted = client.delete(workout_url(training_block_id, workout_id))
    assert deleted.status_code == 204
    assert deleted.content == b""
    assert client.get(workout_url(training_block_id, workout_id)).status_code == 404
    assert client.get(workout_url(training_block_id)).json() == []


def test_workout_routes_are_isolated_by_training_block_owner(auth_client):
    client_a, _ = auth_client
    create_account(client_a)
    block_a = create_training_block(client_a, "Account A block")
    created = client_a.post(workout_url(block_a), json={"notes": "Private"})
    assert created.status_code == 201
    workout_id = created.json()["id"]

    with TestClient(app) as client_b:
        create_account(client_b)
        block_b = create_training_block(client_b, "Account B block")

        assert client_b.get(workout_url(block_a)).status_code == 404
        assert client_b.post(workout_url(block_a), json={}).status_code == 404
        assert client_b.get(workout_url(block_b)).json() == []
        assert client_b.get(workout_url(block_a, workout_id)).status_code == 404
        assert client_b.put(
            workout_url(block_a, workout_id),
            json={"performed_at": "2026-12-28T10:00:00Z", "notes": "Changed"},
        ).status_code == 404
        assert client_b.delete(workout_url(block_a, workout_id)).status_code == 404

    assert client_a.get(workout_url(block_a, workout_id)).status_code == 200
