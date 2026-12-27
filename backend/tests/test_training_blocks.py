from secrets import token_urlsafe
from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app


def create_account(client: TestClient) -> None:
    email = f"blocks-{uuid4().hex}@example.com"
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


def test_training_block_routes_require_authentication(auth_client):
    client, _ = auth_client

    assert client.get("/training-blocks").status_code == 401
    assert client.post(
        "/training-blocks",
        json={"name": "Base strength"},
    ).status_code == 401


def test_authenticated_user_can_crud_training_blocks(auth_client):
    client, _ = auth_client
    create_account(client)

    created = client.post(
        "/training-blocks",
        json={
            "name": "  Base strength  ",
            "start_date": "2026-01-05",
            "end_date": "2026-03-30",
        },
    )

    assert created.status_code == 201
    training_block = created.json()
    assert training_block == {
        "id": training_block["id"],
        "name": "Base strength",
        "start_date": "2026-01-05",
        "end_date": "2026-03-30",
    }
    assert "user_id" not in training_block

    block_id = training_block["id"]
    listed = client.get("/training-blocks")
    assert listed.status_code == 200
    assert listed.json() == [training_block]

    fetched = client.get(f"/training-blocks/{block_id}")
    assert fetched.status_code == 200
    assert fetched.json() == training_block

    updated = client.put(
        f"/training-blocks/{block_id}",
        json={"name": "Hypertrophy", "start_date": None, "end_date": None},
    )
    assert updated.status_code == 200
    assert updated.json() == {
        "id": block_id,
        "name": "Hypertrophy",
        "start_date": None,
        "end_date": None,
    }

    deleted = client.delete(f"/training-blocks/{block_id}")
    assert deleted.status_code == 204
    assert deleted.content == b""
    assert client.get(f"/training-blocks/{block_id}").status_code == 404
    assert client.get("/training-blocks").json() == []


def test_training_blocks_are_isolated_between_users(auth_client):
    client_a, _ = auth_client
    create_account(client_a)

    created = client_a.post(
        "/training-blocks",
        json={"name": "Account A block"},
    )
    assert created.status_code == 201
    block_id = created.json()["id"]

    with TestClient(app) as client_b:
        create_account(client_b)

        assert client_b.get("/training-blocks").status_code == 200
        assert client_b.get("/training-blocks").json() == []
        assert client_b.get(f"/training-blocks/{block_id}").status_code == 404
        assert client_b.put(
            f"/training-blocks/{block_id}",
            json={"name": "Changed by account B"},
        ).status_code == 404
        assert client_b.delete(f"/training-blocks/{block_id}").status_code == 404

    assert client_a.get(f"/training-blocks/{block_id}").status_code == 200


def test_training_block_rejects_client_owner_and_invalid_name(auth_client):
    client, _ = auth_client
    create_account(client)

    client_owner = client.post(
        "/training-blocks",
        json={"name": "Forged owner", "user_id": 999},
    )
    blank_name = client.post("/training-blocks", json={"name": "   "})

    assert client_owner.status_code == 422
    assert blank_name.status_code == 422
    assert client.get("/training-blocks").json() == []
