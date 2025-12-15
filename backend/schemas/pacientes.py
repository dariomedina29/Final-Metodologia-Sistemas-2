from pydantic import BaseModel, Field
from datetime import date

class PacienteIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=50)
    apellido: str = Field(min_length=2, max_length=50)
    dni: str = Field(min_length=7, max_length=8, pattern=r"^\d+$")
    fecha_nacimiento: date
    obra_social: str = Field(min_length=2, max_length=45)

class PacienteOut(PacienteIn):
    id: int
