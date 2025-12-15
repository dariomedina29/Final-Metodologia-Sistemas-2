from fastapi import APIRouter, HTTPException
from config.database import db
from schemas.turnos import TurnoIn, TurnoOut, TurnoEstadoUpdate

router = APIRouter()

@router.get("/", response_model=list[TurnoOut])
async def listar():
    query = """
    SELECT
      id,
      paciente_id,
      medico_id,
      DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha,
      TIME_FORMAT(hora, '%H:%i:%s')  AS hora,
      estado,
      observaciones
    FROM turnos
    ORDER BY fecha DESC, hora DESC
    """
    return await db.fetch_all(query)

@router.post("/", response_model=dict)
async def crear(data: TurnoIn):
    # Llamada a SP transaccional
    try:
        await db.execute(
            "CALL sp_crear_turno(:paciente_id,:medico_id,:fecha,:hora,:estado,:observaciones)",
            data.model_dump()
        )
        return {"ok": True}
    except Exception as e:
        # databases/aiomysql puede devolver error del SIGNAL
        raise HTTPException(400, f"No se pudo crear turno: {str(e)}")

@router.patch("/{turno_id}/estado", response_model=dict)
async def cambiar_estado(turno_id: int, data: TurnoEstadoUpdate):
    row = await db.fetch_one("SELECT id FROM turnos WHERE id=:id", {"id": turno_id})
    if not row:
        raise HTTPException(404, "Turno no encontrado")
    await db.execute("UPDATE turnos SET estado=:estado WHERE id=:id", {"estado": data.estado, "id": turno_id})
    return {"ok": True}

@router.delete("/{turno_id}", response_model=dict)
async def eliminar(turno_id: int):
    await db.execute("DELETE FROM turnos WHERE id=:id", {"id": turno_id})
    return {"ok": True}
