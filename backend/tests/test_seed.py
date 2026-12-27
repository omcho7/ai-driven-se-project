from sqlalchemy import select

from app.models import Tag
from app.seed import CANONICAL_TAGS, seed_tags


def test_seed_adds_each_canonical_tag_once(database_session):
    seed_tags(database_session)
    seed_tags(database_session)

    tag_names = list(database_session.scalars(select(Tag.name).order_by(Tag.name)))

    assert sorted(tag_names) == sorted(CANONICAL_TAGS)
    assert len(tag_names) == 6
