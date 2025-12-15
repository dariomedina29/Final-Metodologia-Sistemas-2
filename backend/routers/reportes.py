from fastapi import APIRouter
from config.database import db

router = APIRouter()

# ✅ 1) TURNOS DETALLE (JOIN) -> para que en el frontend salga paciente/medico con nombre
@router.get("/turnos-detalle")
async def turnos_detalle():
    query = """
  SELECT
    t.id,
    t.paciente_id,
    t.medico_id,
    DATE_FORMAT(t.fecha, '%Y-%m-%d') AS fecha,
    TIME_FORMAT(t.hora,  '%H:%i:%s') AS hora,
    t.estado,
    CONCAT(p.apellido, ' ', p.nombre) AS paciente,
    CONCAT(m.apellido, ' ', m.nombre) AS medico,
    m.especialidad AS especialidad
  FROM turnos t
  INNER JOIN pacientes p ON p.id = t.paciente_id
  INNER JOIN medicos m    ON m.id = t.medico_id
  ORDER BY t.fecha DESC, t.hora DESC

    """
    return await db.fetch_all(query)


# ✅ 2) SUBQUERY: médicos que tienen turnos pendientes
@router.get("/medicos-con-pendientes")
async def medicos_con_pendientes():
    query = """
    SELECT *
    FROM medicos
    WHERE id IN (
        SELECT DISTINCT medico_id
        FROM turnos
        WHERE estado = 'pendiente'
    )
    ORDER BY apellido, nombre
    """
    return await db.fetch_all(query)


# ✅ 3) GROUP BY: cantidad de turnos por especialidad
@router.get("/turnos-por-especialidad")
async def turnos_por_especialidad():
    query = """
    SELECT
      m.especialidad AS especialidad,
      COUNT(*) AS cantidad_turnos
    FROM turnos t
    INNER JOIN medicos m ON m.id = t.medico_id
    GROUP BY m.especialidad
    ORDER BY cantidad_turnos DESC
    """
    return await db.fetch_all(query)
