from secrets import token_urlsafe
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.main import app
from app.models import Tag
from app.seed import CANONICAL_TAGS, seed_tags


def create_account(client: TestClient) -> None:
    email = f"tags-{uuid4().hex}@example.com"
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


def seed_canonical_tags(engine: Engine) -> dict[str, int]:
    with Session(engine) as session:
        seed_tags(session)
        return {
            tag.name: tag.id
            for tag in session.scalars(select(Tag))
        }


def workout_tags_url(training_block_id: int, workout_id: int) -> str:
    return f"/training-blocks/{training_block_id}/workouts/{workout_id}/tags"


def test_tag_routes_require_authentication(auth_client):
    client, _ = auth_client
    assert client.get("/tags").status_code == 401
    assert client.put(
        workout_tags_url(1, 1),
        json={"tag_ids": []},
    ).status_code == 401


def test_tag_catalog_returns_only_six_canonical_tags(auth_client):
    client, engine = auth_client
    create_account(client)
    seed_canonical_tags(engine)
    with Session(engine) as session:
        session.add(Tag(name="Custom tag"))
        session.commit()

    response = client.get("/tags")

    assert response.status_code == 200
    assert [tag["name"] for tag in response.json()] == list(CANONICAL_TAGS)
    assert len(response.json()) == 6
    assert all(set(tag) == {"id", "name"} for tag in response.json())


def test_workout_tags_can_be_replaced_and_cleared(auth_client):
    client, engine = auth_client
    create_account(client)
    block_id = create_training_block(client, "Tag block")
    workout_id = create_workout(client, block_id)
    tag_ids = seed_canonical_tags(engine)
    selected_ids = [tag_ids["Good Energy"], tag_ids["Sore"]]

    assigned = client.put(
        workout_tags_url(block_id, workout_id),
        json={"tag_ids": selected_ids},
    )

    assert assigned.status_code == 200
    assert {tag["id"] for tag in assigned.json()["tags"]} == set(selected_ids)
    details = client.get(f"/training-blocks/{block_id}/workouts/{workout_id}")
    assert details.status_code == 200
    assert details.json()["tags"] == assigned.json()["tags"]

    cleared = client.put(
        workout_tags_url(block_id, workout_id),
        json={"tag_ids": []},
    )
    assert cleared.status_code == 200
    assert cleared.json()["tags"] == []
    assert client.get(
        f"/training-blocks/{block_id}/workouts/{workout_id}"
    ).json()["tags"] == []


def test_workout_tag_replacement_rejects_unknown_noncanonical_and_duplicate_ids(
    auth_client,
):
    client, engine = auth_client
    create_account(client)
    block_id = create_training_block(client, "Invalid tag block")
    workout_id = create_workout(client, block_id)
    tags_by_name = seed_canonical_tags(engine)
    canonical_id = tags_by_name["PR Hit"]
    with Session(engine) as session:
        custom_tag = Tag(name="Custom tag")
        session.add(custom_tag)
        session.commit()
        custom_tag_id = custom_tag.id

    path = workout_tags_url(block_id, workout_id)
    for ids in ([9999], [custom_tag_id], [canonical_id, canonical_id]):
        response = client.put(path, json={"tag_ids": ids})
        assert response.status_code == 422

    assert client.get(
        f"/training-blocks/{block_id}/workouts/{workout_id}"
    ).json()["tags"] == []


def test_workout_tag_replacement_hides_non_owned_and_missing_resources(
    auth_client,
):
    client_a, engine = auth_client
    create_account(client_a)
    block_a = create_training_block(client_a, "Account A block")
    workout_a = create_workout(client_a, block_a)
    tag_ids = seed_canonical_tags(engine)

    with TestClient(app) as client_b:
        create_account(client_b)
        block_b = create_training_block(client_b, "Account B block")
        workout_b = create_workout(client_b, block_b)
        payload = {"tag_ids": [tag_ids["Fatigued"]]}

        assert client_b.put(
            workout_tags_url(999, workout_a),
            json=payload,
        ).status_code == 404
        assert client_b.put(
            workout_tags_url(block_a, workout_a),
            json=payload,
        ).status_code == 404
        assert client_b.put(
            workout_tags_url(block_b, 999),
            json=payload,
        ).status_code == 404
        assert client_b.get(
            f"/training-blocks/{block_b}/workouts/{workout_b}"
        ).json()["tags"] == []

    assert client_a.get(
        f"/training-blocks/{block_a}/workouts/{workout_a}"
    ).json()["tags"] == []
