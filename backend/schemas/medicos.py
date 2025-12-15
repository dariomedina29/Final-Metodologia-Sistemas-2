from pydantic import BaseModel, Field

class MedicoIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=50)
    apellido: str = Field(min_length=2, max_length=50)
    especialidad: str = Field(min_length=2, max_length=50)
    matricula_profesional: str = Field(min_length=4, max_length=10)

class MedicoOut(MedicoIn):
    id: int
