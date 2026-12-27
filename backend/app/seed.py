from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import create_database_engine
from app.models import Tag

CANONICAL_TAGS = (
    "Good Energy",
    "Fatigued",
    "PR Hit",
    "Joint Tightness",
    "Rushed",
    "Sore",
)


def seed_tags(session: Session) -> None:
    existing_names = set(session.scalars(select(Tag.name)))
    missing_tags = [
        Tag(name=name) for name in CANONICAL_TAGS if name not in existing_names
    ]
    if missing_tags:
        session.add_all(missing_tags)
        session.commit()


def main() -> None:
    engine = create_database_engine()
    try:
        with Session(engine) as session:
            seed_tags(session)
    finally:
        engine.dispose()

    print(f"Ensured {len(CANONICAL_TAGS)} canonical workout tags.")


if __name__ == "__main__":
    main()
