from secrets import token_urlsafe
from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app


def create_account(client: TestClient) -> None:
    email = f"sets-{uuid4().hex}@example.com"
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


def create_workout(client: TestClient, training_block_id: int) -> int:
    response = client.post(
        f"/training-blocks/{training_block_id}/workouts",
        json={},
    )
    assert response.status_code == 201
    return response.json()["id"]


def create_exercise(client: TestClient, name: str = "Barbell squat") -> int:
    response = client.post("/exercises", json={"name": name})
    assert response.status_code == 201
    return response.json()["id"]


def sets_url(training_block_id: int, workout_id: int, set_id: int | None = None):
    path = f"/training-blocks/{training_block_id}/workouts/{workout_id}/sets"
    return path if set_id is None else f"{path}/{set_id}"


def test_exercise_catalog_and_set_routes_require_authentication(auth_client):
    client, _ = auth_client
    payload = {
        "exercise_id": 1,
        "set_number": 1,
        "reps": 5,
        "weight": 100,
    }

    assert client.get("/exercises").status_code == 401
    assert client.post("/exercises", json={"name": "Squat"}).status_code == 401
    assert client.get(sets_url(1, 1)).status_code == 401
    assert client.post(sets_url(1, 1), json=payload).status_code == 401
    assert client.put(sets_url(1, 1, 1), json=payload).status_code == 401
    assert client.delete(sets_url(1, 1, 1)).status_code == 401


def test_exercise_catalog_is_shared_and_rejects_duplicate_names(auth_client):
    client, _ = auth_client
    create_account(client)

    assert client.get("/exercises").status_code == 200
    created = client.post("/exercises", json={"name": "  Barbell squat  "})
    assert created.status_code == 201
    assert created.json()["name"] == "Barbell squat"

    listed = client.get("/exercises")
    assert listed.status_code == 200
    assert listed.json() == [created.json()]
    assert client.post(
        "/exercises",
        json={"name": "Barbell squat"},
    ).status_code == 409
    assert client.get("/exercises").json() == [created.json()]


def test_nested_workout_set_crud_and_constraints(auth_client):
    client, _ = auth_client
    create_account(client)
    training_block_id = create_training_block(client, "Set block")
    workout_id = create_workout(client, training_block_id)
    exercise_id = create_exercise(client)
    set_collection = sets_url(training_block_id, workout_id)
    payload = {
        "exercise_id": exercise_id,
        "set_number": 1,
        "reps": 5,
        "weight": 100,
    }

    assert client.get(set_collection).status_code == 200
    created = client.post(set_collection, json=payload)
    assert created.status_code == 201
    workout_set = created.json()
    assert workout_set["workout_id"] == workout_id
    assert workout_set["exercise_id"] == exercise_id
    assert workout_set["set_number"] == 1
    assert workout_set["reps"] == 5
    assert float(workout_set["weight"]) == 100

    listed = client.get(set_collection)
    assert listed.status_code == 200
    assert listed.json() == [workout_set]

    duplicate = client.post(set_collection, json=payload)
    assert duplicate.status_code == 409

    for invalid_values in (
        {"set_number": 0},
        {"reps": 0},
        {"weight": -1},
    ):
        invalid_payload = {**payload, **invalid_values}
        assert client.post(set_collection, json=invalid_payload).status_code == 422

    second_set = client.post(
        set_collection,
        json={**payload, "set_number": 2},
    )
    assert second_set.status_code == 201

    set_id = workout_set["id"]
    updated = client.put(
        sets_url(training_block_id, workout_id, set_id),
        json={**payload, "reps": 8, "weight": 105.5},
    )
    assert updated.status_code == 200
    assert updated.json()["reps"] == 8
    assert float(updated.json()["weight"]) == 105.5

    conflicting_update = client.put(
        sets_url(training_block_id, workout_id, set_id),
        json={**payload, "set_number": 2},
    )
    assert conflicting_update.status_code == 409

    deleted = client.delete(sets_url(training_block_id, workout_id, set_id))
    assert deleted.status_code == 204
    assert deleted.content == b""
    assert client.put(
        sets_url(training_block_id, workout_id, set_id),
        json=payload,
    ).status_code == 404

    assert client.post(
        set_collection,
        json={**payload, "exercise_id": 999},
    ).status_code == 404


def test_set_routes_hide_non_owned_blocks_workouts_and_sets(auth_client):
    client_a, _ = auth_client
    create_account(client_a)
    block_a = create_training_block(client_a, "Account A block")
    workout_a = create_workout(client_a, block_a)
    exercise_id = create_exercise(client_a, "Shared exercise")
    set_payload = {
        "exercise_id": exercise_id,
        "set_number": 1,
        "reps": 5,
        "weight": 100,
    }
    created_set = client_a.post(
        sets_url(block_a, workout_a),
        json=set_payload,
    )
    assert created_set.status_code == 201
    set_id = created_set.json()["id"]

    with TestClient(app) as client_b:
        create_account(client_b)
        block_b = create_training_block(client_b, "Account B block")
        workout_b = create_workout(client_b, block_b)
        foreign_sets = sets_url(block_a, workout_a)

        assert client_b.get(sets_url(999, workout_a)).status_code == 404
        assert client_b.get(sets_url(block_a, workout_a)).status_code == 404
        assert client_b.post(foreign_sets, json=set_payload).status_code == 404
        assert client_b.put(
            sets_url(block_a, workout_a, set_id),
            json=set_payload,
        ).status_code == 404
        assert client_b.delete(
            sets_url(block_a, workout_a, set_id)
        ).status_code == 404
        assert client_b.get(sets_url(block_b, workout_b)).json() == []
        assert client_b.put(
            sets_url(block_b, workout_b, 999),
            json=set_payload,
        ).status_code == 404

    assert client_a.get(sets_url(block_a, workout_a)).json() == [created_set.json()]
