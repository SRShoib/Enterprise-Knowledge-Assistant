from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.core.security import get_password_hash


def seed_users() -> None:
    db = SessionLocal()
    users = [
        {
            "full_name": "SHOIB Admin",
            "email": "admin@example.com",
            "password": "Admin123!",
            "role": UserRole.ADMIN,
        },
        {
            "full_name": "Helal HR",
            "email": "hr@example.com",
            "password": "Hr123456!",
            "role": UserRole.HR,
        },
        {
            "full_name": "Aminul Engineer",
            "email": "engineer@example.com",
            "password": "Eng123456!",
            "role": UserRole.ENGINEER,
        },
        {
            "full_name": "Sami Sales",
            "email": "sales@example.com",
            "password": "Sales123!",
            "role": UserRole.SALES,
        },
    ]

    for user_data in users:
        existing = db.query(User).filter(User.email == user_data["email"]).first()
        if existing:
            continue
        db.add(
            User(
                full_name=user_data["full_name"],
                email=user_data["email"],
                hashed_password=get_password_hash(user_data["password"]),
                role=user_data["role"],
                is_active=True,
            )
        )

    db.commit()
    db.close()


if __name__ == "__main__":
    seed_users()

