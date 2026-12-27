from secrets import token_urlsafe
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import User
from app.security import verify_password


@pytest.fixture
def auth_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    def override_get_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client, engine
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def create_account(client):
    email = f"auth-{uuid4().hex}@example.com"
    password = token_urlsafe(24)
    response = client.post(
        "/auth/register",
        json={"email": email, "password": password},
    )
    assert response.status_code == 201
    return email, password


def test_registration_hashes_password_and_rejects_duplicate(auth_client):
    client, engine = auth_client
    email = f"auth-{uuid4().hex}@example.com"
    password = token_urlsafe(24)
    payload = {"email": email, "password": password}

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 201
    assert set(response.json()) == {"id", "email"}
    with Session(engine) as session:
        user = session.scalar(select(User).where(User.email == email))
        assert user is not None
        assert user.password_hash != password
        assert verify_password(password, user.password_hash)

    duplicate = client.post("/auth/register", json=payload)
    assert duplicate.status_code == 409


def test_login_sets_httponly_cookie_and_rejects_invalid_password(auth_client):
    client, _ = auth_client
    email, password = create_account(client)

    invalid_login = client.post(
        "/auth/login",
        json={"email": email, "password": token_urlsafe(24)},
    )
    assert invalid_login.status_code == 401

    login = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )

    assert login.status_code == 200
    assert set(login.json()) == {"id", "email"}
    set_cookie = login.headers["set-cookie"].lower()
    assert "httponly" in set_cookie
    assert "samesite=lax" in set_cookie


def test_current_user_requires_cookie_and_logout_clears_it(auth_client):
    client, _ = auth_client
    email, password = create_account(client)

    assert client.get("/auth/me").status_code == 401

    login = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200

    current_user = client.get("/auth/me")
    assert current_user.status_code == 200
    assert current_user.json() == {"id": login.json()["id"], "email": email}
    assert "password_hash" not in current_user.json()

    logout = client.post("/auth/logout")
    assert logout.status_code == 204
    assert "expires=" in logout.headers["set-cookie"].lower()
    assert client.get("/auth/me").status_code == 401


def test_auth_cors_allows_credentials(auth_client):
    client, _ = auth_client

    response = client.options(
        "/auth/me",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == (
        "http://localhost:5173"
    )
    assert response.headers["access-control-allow-credentials"] == "true"
