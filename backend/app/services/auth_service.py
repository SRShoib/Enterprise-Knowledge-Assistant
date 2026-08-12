from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.user import User, UserRole
from app.schemas.auth import PasswordChange, ProfileUpdate, TokenResponse, UserCreate, UserLogin
from app.services.audit_service import audit_service


class AuthService:
    def register_user(self, db: Session, payload: UserCreate) -> User:
        if payload.role == UserRole.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin accounts cannot be self-registered.",
            )

        existing = db.query(User).filter(User.email == payload.email).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email already exists.",
            )

        user = User(
            full_name=payload.full_name,
            email=payload.email,
            hashed_password=get_password_hash(payload.password),
            role=payload.role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    # A precomputed bcrypt hash of a dummy password. Verifying against it when
    # the email is unknown keeps login timing roughly constant, so attackers
    # cannot enumerate registered emails by measuring response time.
    _dummy_password_hash = get_password_hash("invalid-login-placeholder")

    def login_user(self, db: Session, payload: UserLogin) -> TokenResponse:
        user = db.query(User).filter(User.email == payload.email).first()
        password_hash = user.hashed_password if user else self._dummy_password_hash
        password_ok = verify_password(payload.password, password_hash)
        if not user or not password_ok:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        token = create_access_token(subject=user.email)
        return TokenResponse(access_token=token, user=user)

    def update_profile(self, db: Session, current_user: User, payload: ProfileUpdate) -> TokenResponse:
        if payload.email != current_user.email:
            existing = db.query(User).filter(User.email == payload.email).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="A user with this email already exists.",
                )
            current_user.email = payload.email
        current_user.full_name = payload.full_name
        db.commit()
        db.refresh(current_user)

        audit_service.log_action(
            db=db,
            action="profile_updated",
            resource_type="user",
            resource_id=str(current_user.id),
            user_id=current_user.id,
            details="Name or email updated",
        )

        # The JWT subject is the email, so issue a fresh token in case it changed.
        token = create_access_token(subject=current_user.email)
        return TokenResponse(access_token=token, user=current_user)

    def change_password(self, db: Session, current_user: User, payload: PasswordChange) -> dict[str, str]:
        if not verify_password(payload.current_password, current_user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Current password is incorrect.",
            )
        current_user.hashed_password = get_password_hash(payload.new_password)
        db.commit()

        audit_service.log_action(
            db=db,
            action="password_changed",
            resource_type="user",
            resource_id=str(current_user.id),
            user_id=current_user.id,
        )
        return {"detail": "Password updated successfully."}


auth_service = AuthService()
