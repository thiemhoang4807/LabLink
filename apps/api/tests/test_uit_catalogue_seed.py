from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.database import Base
from app.models import Application, Lab, Publication, User
from app.seed import UIT_LABS_METADATA, seed_demo, seed_uit_catalogue


def test_uit_catalogue_seed_is_idempotent_and_marked_as_demo(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'catalogue.db'}")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        seed_demo(db)
        seed_uit_catalogue(db)

        labs = db.scalars(select(Lab)).all()
        users = db.scalars(select(User)).all()
        applications = db.scalars(select(Application)).all()
        publications = db.scalars(select(Publication)).all()

        assert {lab.slug for lab in labs} == {item["id"] for item in UIT_LABS_METADATA}
        assert len(labs) == 24
        assert len(applications) == 7
        assert publications == []
        supervisors = {item["supervisor"] for item in UIT_LABS_METADATA}
        assert all(user.name in supervisors for user in users if user.role == "lecturer")
        assert all(user.name.startswith("DEMO · ") for user in users if user.role == "student")
        assert all("chưa được nhóm nghiên cứu xác nhận" in lab.description for lab in labs)

    engine.dispose()
