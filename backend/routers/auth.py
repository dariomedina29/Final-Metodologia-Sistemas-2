from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException
from jose import jwt
import bcrypt

from config.database import db
from schemas.usuarios import LoginIn, TokenOut

router = APIRouter()

SECRET_KEY = "cambia_esto_por_una_clave_larga_y_segura_123456789"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 120


def crear_token(data: dict, expires_minutes: int = ACCESS_TOKEN_EXPIRE_MINUTES) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=expires_minutes)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/register")
async def register(payload: dict):
    """
    Espera:
    {
      "nombre": "Administrador",
      "email": "admin@mail.com",
      "password": "1234"
    }
    """
    try:
        nombre = (payload.get("nombre") or "").strip()
        email = (payload.get("email") or "").strip()
        password = payload.get("password") or ""

        if len(nombre) < 2:
            raise HTTPException(status_code=400, detail="Nombre requerido (mínimo 2 caracteres)")
        if "@" not in email or "." not in email:
            raise HTTPException(status_code=400, detail="Email inválido")
        if len(password) < 4:
            raise HTTPException(status_code=400, detail="Password mínimo 4 caracteres")

        existe = await db.fetch_one(
            "SELECT id FROM `usuarios` WHERE email = :email",
            {"email": email}
        )
        if existe:
            raise HTTPException(status_code=400, detail="Ese email ya está registrado")

        hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

        await db.execute(
            "INSERT INTO `usuarios` (nombre, email, `contraseña`) VALUES (:nombre, :email, :pass)",
            {"nombre": nombre, "email": email, "pass": hashed}
        )

        return {"ok": True, "msg": "Usuario creado"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error registrando usuario: {e}")


@router.post("/login", response_model=TokenOut)
async def login(payload: LoginIn):
    try:
        user = await db.fetch_one(
            "SELECT id, nombre, email, `contraseña` FROM `usuarios` WHERE email = :email",
            {"email": payload.email}
        )

        if not user:
            raise HTTPException(status_code=401, detail="Credenciales inválidas")

        pass_ok = bcrypt.checkpw(
            payload.password.encode("utf-8"),
            str(user["contraseña"]).encode("utf-8")
        )
        if not pass_ok:
            raise HTTPException(status_code=401, detail="Credenciales inválidas")

        token = crear_token({"sub": str(user["id"]), "email": user["email"], "nombre": user["nombre"]})
        return {"access_token": token, "token_type": "bearer"}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en login: {e}")
