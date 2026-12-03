import secrets
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from .. import crud, models
from ..config import get_settings
from ..dependencies import CurrentUserDep, SessionDep
from ..security import create_access_token, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=models.StaffUserRead,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: models.StaffUserCreate,
    session: SessionDep,
    x_registration_key: Annotated[str | None, Header()] = None,
) -> Any:
    registration_key = get_settings().staff_registration_key
    if (
        registration_key is None
        or not registration_key.get_secret_value().strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Staff registration is disabled.",
        )
    if x_registration_key is None or not secrets.compare_digest(
        x_registration_key, registration_key.get_secret_value()
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A valid staff registration key is required.",
        )
    return crud.create_user(
        session, email=payload.email, password=payload.password
    )


@router.post("/token", response_model=models.AccessToken)
def login(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    session: SessionDep,
) -> Any:
    user = crud.get_user_by_email(session, form_data.username)
    if user is None or not verify_password(
        form_data.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(subject=str(user.staff_user_id))
    return models.AccessToken(access_token=token)


@router.get("/me", response_model=models.StaffUserRead)
def read_me(current_user: CurrentUserDep) -> Any:
    return current_user
