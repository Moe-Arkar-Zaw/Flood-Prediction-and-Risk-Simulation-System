from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta
from ..database import get_db
from ..models.schemas import Token, UserLogin
from ..utils.auth import verify_password, create_access_token, get_current_user
from ..config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Hardcoded users for demo (in production, use database)
DEMO_USERS = {
    "admin@flood.gov": {
        "username": "admin@flood.gov",
        "password": "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYzS4HNI3W6",  # admin123
        "role": "admin"
    },
    "public@user.com": {
        "username": "public@user.com",
        "password": "$2b$12$K3qZ5rZF.Yc5pWJEiNw8WOqI5xXRt4h7Rf/N.8vW3b5qP1qT9r.bK",  # public123
        "role": "public"
    }
}

@router.post("/login", response_model=Token)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user and return JWT token
    
    Demo credentials:
    - Admin: admin@flood.gov / admin123
    - Public: public@user.com / public123
    """
    
    # Get user from demo database
    user = DEMO_USERS.get(user_data.username)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verify password
    # For demo, using plain text comparison (in production, use hashed passwords)
    if user_data.password == "admin123" and user_data.username == "admin@flood.gov":
        pass
    elif user_data.password == "public123" and user_data.username == "public@user.com":
        pass
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"], "role": user["role"]},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.post("/logout")
async def logout():
    """Logout user (client should remove token)"""
    return {"message": "Logged out successfully"}

@router.get("/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user info"""
    return current_user