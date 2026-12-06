import os
import sys
from sqlalchemy import inspect

# Ensure UTF-8 output encoding for Windows terminal
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Allow running from either repository root or backend/
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from app.database import (
    Base,
    DB_CONNECTION_ERROR,
    DB_HOST,
    IS_SUPABASE_CONNECTED,
    SessionLocal,
    engine,
)
from app import models
from app.main import seed_database


def main() -> int:
    print(f"Checking Supabase PostgreSQL connection ({DB_HOST})...")
    if not IS_SUPABASE_CONNECTED:
        print(f"[ERROR] Failed to connect to Supabase PostgreSQL: {DB_CONNECTION_ERROR}")
        return 1

    print("[SUCCESS] Connected to Supabase PostgreSQL!")

    # Create tables if they do not exist
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    print(f"[SUCCESS] Tables in database: {tables}")

    # Seed initial demo data if Users table is empty
    db = SessionLocal()
    try:
        if not db.query(models.User).first():
            seed_result = seed_database(db=db)
            print(f"[SEED] {seed_result.get('message')}")
        else:
            print("[INFO] Database already has user records; skipping seed.")

        user_count = db.query(models.User).count()
        room_count = db.query(models.Room).count()
        visitor_count = db.query(models.Visitor).count()
        meeting_count = db.query(models.Meeting).count()
        attendee_count = db.query(models.MeetingAttendee).count()
        notif_count = db.query(models.Notification).count()

        print(
            "[VERIFIED] Row counts -> "
            f"Users: {user_count}, Rooms: {room_count}, Visitors: {visitor_count}, "
            f"Meetings: {meeting_count}, MeetingAttendees: {attendee_count}, Notifications: {notif_count}"
        )
    finally:
        db.close()

    print("\n>>> Supabase PostgreSQL setup and verification completed successfully! <<<")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
