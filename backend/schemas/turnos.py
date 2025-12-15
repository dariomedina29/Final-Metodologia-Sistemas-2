from pydantic import BaseModel, Field
from datetime import date, time

class TurnoIn(BaseModel):
    paciente_id: int
    medico_id: int
    fecha: date
    hora: time
    estado: str = Field(min_length=3, max_length=15)
    observaciones: str = Field(min_length=0, max_length=100)

class TurnoOut(TurnoIn):
    id: int

class TurnoEstadoUpdate(BaseModel):
    estado: str = Field(min_length=3, max_length=15)
