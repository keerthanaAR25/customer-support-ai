"""
One-off script to promote/create an admin user so you can access the
Admin Dashboard and Analytics Dashboard.

Usage:
    python -m backend.scripts.create_admin admin@example.com "Admin User" adminpass123
"""
import sys
from backend.database.db import SessionLocal, init_db
from backend.models.user import User
from backend.core.security import hash_password


def create_admin(email: str, name: str, password: str):
    init_db()
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            user.is_admin = True
            print(f"Existing user {email} promoted to admin.")
        else:
            user = User(name=name, email=email, hashed_password=hash_password(password), is_admin=True)
            db.add(user)
            print(f"Created new admin user {email}.")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Usage: python -m backend.scripts.create_admin <email> <name> <password>")
        sys.exit(1)
    create_admin(sys.argv[1], sys.argv[2], sys.argv[3])
