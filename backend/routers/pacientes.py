from fastapi import APIRouter, HTTPException
from config.database import db
from schemas.pacientes import PacienteIn, PacienteOut

router = APIRouter()

@router.get("/", response_model=list[PacienteOut])
async def listar():
    return await db.fetch_all("SELECT * FROM pacientes ORDER BY id DESC")

@router.get("/{paciente_id}", response_model=PacienteOut)
async def obtener(paciente_id: int):
    row = await db.fetch_one("SELECT * FROM pacientes WHERE id=:id", {"id": paciente_id})
    if not row:
        raise HTTPException(404, "Paciente no encontrado")
    return row

@router.post("/", response_model=dict)
async def crear(data: PacienteIn):
    # DNI único
    existe = await db.fetch_one("SELECT id FROM pacientes WHERE dni=:dni", {"dni": data.dni})
    if existe:
        raise HTTPException(400, "DNI ya registrado")

    q = """
    INSERT INTO pacientes(nombre, apellido, dni, fecha_nacimiento, obra_social)
    VALUES(:nombre, :apellido, :dni, :fecha_nacimiento, :obra_social)
    """
    new_id = await db.execute(q, data.model_dump())
    return {"ok": True, "id": new_id}

@router.put("/{paciente_id}", response_model=dict)
async def actualizar(paciente_id: int, data: PacienteIn):
    row = await db.fetch_one("SELECT id FROM pacientes WHERE id=:id", {"id": paciente_id})
    if not row:
        raise HTTPException(404, "Paciente no encontrado")

    # dni único (excepto el propio)
    existe = await db.fetch_one(
        "SELECT id FROM pacientes WHERE dni=:dni AND id<>:id",
        {"dni": data.dni, "id": paciente_id}
    )
    if existe:
        raise HTTPException(400, "DNI ya registrado por otro paciente")

    q = """
    UPDATE pacientes
    SET nombre=:nombre, apellido=:apellido, dni=:dni,
        fecha_nacimiento=:fecha_nacimiento, obra_social=:obra_social
    WHERE id=:id
    """
    payload = data.model_dump() | {"id": paciente_id}
    await db.execute(q, payload)
    return {"ok": True}

@router.delete("/{paciente_id}", response_model=dict)
async def eliminar(paciente_id: int):
    # si tiene turnos, por FK RESTRICT en turnos → mejor avisar antes
    t = await db.fetch_one("SELECT id FROM turnos WHERE paciente_id=:id LIMIT 1", {"id": paciente_id})
    if t:
        raise HTTPException(400, "No se puede eliminar: el paciente tiene turnos")
    await db.execute("DELETE FROM pacientes WHERE id=:id", {"id": paciente_id})
    return {"ok": True}
