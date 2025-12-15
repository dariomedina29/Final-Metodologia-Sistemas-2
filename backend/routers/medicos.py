from fastapi import APIRouter, HTTPException
from config.database import db
from schemas.medicos import MedicoIn, MedicoOut

router = APIRouter()

@router.get("/", response_model=list[MedicoOut])
async def listar():
    query = """
    SELECT *
    FROM medicos
    ORDER BY apellido, nombre
    """
    return await db.fetch_all(query)

@router.get("/{medico_id}", response_model=MedicoOut)
async def obtener(medico_id: int):
    medico = await db.fetch_one(
        "SELECT * FROM medicos WHERE id = :id",
        {"id": medico_id}
    )
    if not medico:
        raise HTTPException(status_code=404, detail="Médico no encontrado")
    return medico

@router.post("/", response_model=dict)
async def crear(data: MedicoIn):
    existe = await db.fetch_one(
        "SELECT id FROM medicos WHERE matricula_profesional = :mat",
        {"mat": data.matricula_profesional}
    )
    if existe:
        raise HTTPException(status_code=400, detail="La matrícula profesional ya existe")

    query = """
    INSERT INTO medicos (nombre, apellido, especialidad, matricula_profesional)
    VALUES (:nombre, :apellido, :especialidad, :matricula_profesional)
    """
    new_id = await db.execute(query, data.model_dump())
    return {"ok": True, "id": new_id}

@router.put("/{medico_id}", response_model=dict)
async def actualizar(medico_id: int, data: MedicoIn):
    medico = await db.fetch_one(
        "SELECT id FROM medicos WHERE id = :id",
        {"id": medico_id}
    )
    if not medico:
        raise HTTPException(status_code=404, detail="Médico no encontrado")

    existe = await db.fetch_one(
        """
        SELECT id FROM medicos
        WHERE matricula_profesional = :mat
        AND id <> :id
        """,
        {"mat": data.matricula_profesional, "id": medico_id}
    )
    if existe:
        raise HTTPException(status_code=400, detail="La matrícula profesional ya existe")

    query = """
    UPDATE medicos
    SET nombre = :nombre,
        apellido = :apellido,
        especialidad = :especialidad,
        matricula_profesional = :matricula_profesional
    WHERE id = :id
    """
    payload = data.model_dump() | {"id": medico_id}
    await db.execute(query, payload)

    return {"ok": True}

@router.delete("/{medico_id}", response_model=dict)
async def eliminar(medico_id: int):
    turno = await db.fetch_one(
        "SELECT id FROM turnos WHERE medico_id = :id LIMIT 1",
        {"id": medico_id}
    )
    if turno:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar el médico porque tiene turnos asignados"
        )

    await db.execute(
        "DELETE FROM medicos WHERE id = :id",
        {"id": medico_id}
    )
    return {"ok": True}
