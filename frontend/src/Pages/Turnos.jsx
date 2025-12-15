import { useEffect, useMemo, useState } from "react";
import { getJSON, postJSON, patchJSON, del } from "../api.js";
import jsPDF from "jspdf";

function validar(t) {
  if (!t.paciente_id) return "Seleccioná un paciente";
  if (!t.medico_id) return "Seleccioná un médico";
  if (!t.fecha) return "Fecha requerida";
  if (!t.hora) return "Hora requerida";
  if (!t.estado || t.estado.trim().length < 3) return "Estado requerido";
  if ((t.observaciones || "").length > 100) return "Observaciones máximo 100 caracteres";
  return null;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

// Genera un identificador “institucional” con ID + fecha (no es PAMI, pero queda pro)
function generarIdentificadorTurno(turno) {
  // Ejemplo: T-000004-20261021-1522
  const id = String(turno.id).padStart(6, "0");
  const f = String(turno.fecha).slice(0, 10).replaceAll("-", "");
  const h = String(turno.hora).slice(0, 5).replaceAll(":", "");
  return `T-${id}-${f}-${h}`;
}

function generarComprobantePDF({ turno, pacienteFull }) {
  // formato tipo ticket
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });

  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Caja principal
  doc.setLineWidth(0.6);
  doc.rect(8, 8, w - 16, h - 16);

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("COMPROBANTE DE TURNO", 12, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Sistema de Gestión de Turnos", 12, 24);

  // Caja identificador (arriba a la derecha)
  const ident = generarIdentificadorTurno(turno);
  const boxX = w - 85;
  const boxY = 10;
  const boxW = 75;
  const boxH = 22;

  doc.setLineWidth(0.6);
  doc.rect(boxX, boxY, boxW, boxH);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("IDENTIFICADOR DEL TURNO", boxX + boxW / 2, boxY + 7, { align: "center" });

  doc.setFontSize(12);
  doc.text(ident, boxX + boxW / 2, boxY + 16, { align: "center" });

  // Línea separadora
  doc.setLineWidth(0.3);
  doc.line(12, 30, w - 12, 30);

  // Datos del turno
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);

  const leftX = 12;
  let y = 38;

  const escribirLinea = (label, value) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, leftX, y);
    doc.setFont("helvetica", "normal");
    doc.text(String(value ?? "-"), leftX + 35, y);
    y += 7;
  };

  escribirLinea("FECHA", String(turno.fecha).slice(0, 10));
  escribirLinea("HORA", String(turno.hora).slice(0, 5));
  escribirLinea("ESTADO", turno.estado);
  escribirLinea("ESPECIALIDAD", turno.especialidad);
  escribirLinea("PROFESIONAL", turno.medico);

  // Caja datos paciente
  y += 2;
  doc.setLineWidth(0.3);
  doc.line(12, y, w - 12, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("DATOS DEL PACIENTE", 12, y);
  y += 7;

  const pacNombre = pacienteFull
    ? `${pacienteFull.apellido ?? ""} ${pacienteFull.nombre ?? ""}`.trim()
    : turno.paciente;

  const pacDni = pacienteFull?.dni ?? "-";
  const pacObra = pacienteFull?.obra_social ?? pacienteFull?.obraSocial ?? "-";
  const pacTel = pacienteFull?.telefono ?? "-";
  const pacEmail = pacienteFull?.email ?? "-";
  const pacNac = pacienteFull?.fecha_nacimiento ?? pacienteFull?.fechaNacimiento ?? "-";

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("PACIENTE:", 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(pacNombre || "-", 40, y);
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.text("DNI:", 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(String(pacDni), 40, y);

  doc.setFont("helvetica", "bold");
  doc.text("OBRA SOCIAL:", 95, y);
  doc.setFont("helvetica", "normal");
  doc.text(String(pacObra), 130, y);
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.text("TELÉFONO:", 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(String(pacTel), 40, y);

  doc.setFont("helvetica", "bold");
  doc.text("NACIMIENTO:", 95, y);
  doc.setFont("helvetica", "normal");
  doc.text(String(pacNac), 130, y);
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.text("EMAIL:", 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(String(pacEmail), 40, y);
  y += 8;

  // Observaciones
  if ((turno.observaciones || "").trim()) {
    doc.setFont("helvetica", "bold");
    doc.text("OBS:", 12, y);
    doc.setFont("helvetica", "normal");
    const obs = String(turno.observaciones).slice(0, 100);
    doc.text(obs, 40, y);
    y += 6;
  }

  // Pie institucional
  doc.setLineWidth(0.3);
  doc.line(12, h - 20, w - 12, h - 20);

  doc.setFontSize(8);
  doc.setTextColor(80);
  doc.text("Presentar este comprobante el día del turno (impreso o en el celular).", 12, h - 14);
  doc.text(
    `Emitido: ${new Date().toLocaleDateString()} ${pad2(new Date().getHours())}:${pad2(new Date().getMinutes())}`,
    w - 12,
    h - 14,
    { align: "right" }
  );

  doc.save(`Comprobante_Turno_${ident}.pdf`);
}

export default function Turnos() {
  const empty = { paciente_id:"", medico_id:"", fecha:"", hora:"", estado:"pendiente", observaciones:"" };

  const [turnos, setTurnos] = useState([]);       // viene de /reportes/turnos-detalle
  const [pacientes, setPacientes] = useState([]); // ABM pacientes (para sacar datos extra)
  const [medicos, setMedicos] = useState([]);

  const [form, setForm] = useState(empty);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const pacientesById = useMemo(() => {
    const map = new Map();
    pacientes.forEach(p => map.set(Number(p.id), p));
    return map;
  }, [pacientes]);

  async function cargar() {
    setErr(""); setMsg("");

    const results = await Promise.allSettled([
      getJSON("/reportes/turnos-detalle"),
      getJSON("/pacientes/"),
      getJSON("/medicos/"),
    ]);

    const [rDetalle, rPacientes, rMedicos] = results;

    if (rPacientes.status === "fulfilled") setPacientes(rPacientes.value);
    else setErr(prev => (prev ? prev + "\n" : "") + "Error /pacientes: " + rPacientes.reason.message);

    if (rMedicos.status === "fulfilled") setMedicos(rMedicos.value);
    else setErr(prev => (prev ? prev + "\n" : "") + "Error /medicos: " + rMedicos.reason.message);

    if (rDetalle.status === "fulfilled") setTurnos(rDetalle.value);
    else {
      setTurnos([]);
      setErr(prev => (prev ? prev + "\n" : "") + "Error /reportes/turnos-detalle: " + rDetalle.reason.message);
    }
  }

  useEffect(() => { cargar(); }, []);

  function onChange(e) {
    setForm(prev => ({...prev, [e.target.name]: e.target.value}));
  }

  async function crear(e) {
    e.preventDefault();
    setErr(""); setMsg("");

    const payload = {
      ...form,
      paciente_id: Number(form.paciente_id),
      medico_id: Number(form.medico_id),
      observaciones: form.observaciones || ""
    };

    const v = validar(payload);
    if (v) { setErr(v); return; }

    try {
      await postJSON("/turnos/", payload);
      setMsg("Turno creado ✅");
      setForm(empty);
      await cargar();
    } catch(e2) {
      setErr("No se pudo crear (posible conflicto de horario): " + e2.message);
    }
  }

  async function cambiarEstado(id, estado) {
    setErr(""); setMsg("");
    try {
      await patchJSON(`/turnos/${id}/estado`, { estado });
      setMsg("Estado actualizado ✅");
      await cargar();
    } catch(e) {
      setErr("No se pudo cambiar estado: " + e.message);
    }
  }

  async function eliminarTurno(id) {
    if (!confirm("¿Eliminar turno?")) return;
    setErr(""); setMsg("");
    try {
      await del(`/turnos/${id}`);
      setMsg("Turno eliminado ✅");
      await cargar();
    } catch(e) {
      setErr("No se pudo eliminar: " + e.message);
    }
  }

  function descargarComprobante(turno) {
    const pacienteFull = pacientesById.get(Number(turno.paciente_id));
    generarComprobantePDF({ turno, pacienteFull });
  }

  return (
    <>
      <div className="card">
        <h2>Turnos</h2>

        <form onSubmit={crear}>
          <div className="grid">
            <div>
              <label>Paciente</label>
              <select name="paciente_id" value={form.paciente_id} onChange={onChange}>
                <option value="">-- seleccionar --</option>
                {pacientes.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.apellido} {p.nombre} (DNI {p.dni})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Médico</label>
              <select name="medico_id" value={form.medico_id} onChange={onChange}>
                <option value="">-- seleccionar --</option>
                {medicos.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.apellido} {m.nombre} ({m.especialidad})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Fecha</label>
              <input type="date" name="fecha" value={form.fecha} onChange={onChange} />
            </div>

            <div>
              <label>Hora</label>
              <input type="time" name="hora" value={form.hora} onChange={onChange} />
            </div>

            <div>
              <label>Estado</label>
              <select name="estado" value={form.estado} onChange={onChange}>
                <option value="pendiente">pendiente</option>
                <option value="confirmado">confirmado</option>
                <option value="cancelado">cancelado</option>
                <option value="atendido">atendido</option>
              </select>
            </div>

            <div style={{gridColumn:"1 / -1"}}>
              <label>Observaciones (máx 100)</label>
              <textarea name="observaciones" value={form.observaciones} onChange={onChange} />
            </div>
          </div>

          <div className="row" style={{marginTop: 12}}>
            <button className="btn" type="submit">Crear turno</button>
            <button className="btn light" type="button" onClick={() => setForm(empty)}>Limpiar</button>
          </div>

          {err && <div className="error" style={{whiteSpace:"pre-line"}}>{err}</div>}
          {msg && <div className="ok">{msg}</div>}
        </form>
      </div>

      <div className="card">
        <h3>Listado de turnos</h3>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Paciente</th><th>Médico</th><th>Fecha</th><th>Hora</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {turnos.map(t => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.paciente}</td>
                <td>{t.medico}{t.especialidad ? ` (${t.especialidad})` : ""}</td>
                <td>{String(t.fecha).slice(0,10)}</td>
                <td>{String(t.hora).slice(0,5)}</td>
                <td>{t.estado}</td>
                <td className="row">
                  <select
                    value={t.estado}
                    onChange={(e) => cambiarEstado(t.id, e.target.value)}
                    style={{maxWidth: 160}}
                  >
                    <option value="pendiente">pendiente</option>
                    <option value="confirmado">confirmado</option>
                    <option value="cancelado">cancelado</option>
                    <option value="atendido">atendido</option>
                  </select>

                  <button className="btn light" onClick={() => descargarComprobante(t)}>
                    Comprobante PDF
                  </button>

                  <button className="btn danger" onClick={() => eliminarTurno(t.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
            {turnos.length === 0 && (
              <tr><td colSpan="7" className="small">Sin datos</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
