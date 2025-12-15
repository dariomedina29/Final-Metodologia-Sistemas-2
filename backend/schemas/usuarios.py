from pydantic import BaseModel, EmailStr, Field

class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4, max_length=50)

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
