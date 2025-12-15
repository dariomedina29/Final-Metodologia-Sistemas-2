import { useEffect, useState } from "react";
import { getJSON, postJSON, putJSON, del } from "../api.js";

function validar(m) {
  if (!m.nombre || m.nombre.trim().length < 2) return "Nombre inválido";
  if (!m.apellido || m.apellido.trim().length < 2) return "Apellido inválido";
  if (!m.especialidad || m.especialidad.trim().length < 2) return "Especialidad requerida";
  if (!m.matricula_profesional || m.matricula_profesional.trim().length < 4) return "Matrícula inválida (mín 4)";
  return null;
}

export default function Medicos() {
  const empty = { nombre:"", apellido:"", especialidad:"", matricula_profesional:"" };
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function cargar() {
    setErr(""); setMsg("");
    try {
      setLista(await getJSON("/medicos"));
    } catch(e) {
      setErr("Error cargando médicos: " + e.message);
    }
  }

  useEffect(() => { cargar(); }, []);

  function onChange(e) { setForm(prev => ({...prev, [e.target.name]: e.target.value})); }

  function empezarEditar(m) {
    setEditId(m.id);
    setForm({
      nombre: m.nombre ?? "",
      apellido: m.apellido ?? "",
      especialidad: m.especialidad ?? "",
      matricula_profesional: m.matricula_profesional ?? "",
    });
    setErr(""); setMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelar() {
    setEditId(null);
    setForm(empty);
    setErr(""); setMsg("");
  }

  async function guardar(e) {
    e.preventDefault();
    setErr(""); setMsg("");
    const v = validar(form);
    if (v) { setErr(v); return; }

    try {
      if (editId) {
        await putJSON(`/medicos/${editId}`, form);
        setMsg("Médico actualizado ✅");
      } else {
        await postJSON("/medicos", form);
        setMsg("Médico creado ✅");
      }
      cancelar();
      await cargar();
    } catch(e2) {
      setErr("No se pudo guardar: " + e2.message);
    }
  }

  async function eliminar(id) {
    if (!confirm("¿Eliminar médico?")) return;
    setErr(""); setMsg("");
    try {
      await del(`/medicos/${id}`);
      setMsg("Médico eliminado ✅");
      await cargar();
    } catch(e) {
      setErr("No se pudo eliminar: " + e.message);
    }
  }

  return (
    <>
      <div className="card">
        <h2>Médicos</h2>

        <form onSubmit={guardar}>
          <div className="grid">
            <div>
              <label>Nombre</label>
              <input name="nombre" value={form.nombre} onChange={onChange} />
            </div>
            <div>
              <label>Apellido</label>
              <input name="apellido" value={form.apellido} onChange={onChange} />
            </div>
            <div>
              <label>Especialidad</label>
              <input name="especialidad" value={form.especialidad} onChange={onChange} />
            </div>
            <div>
              <label>Matrícula</label>
              <input name="matricula_profesional" value={form.matricula_profesional} onChange={onChange} />
            </div>
          </div>

          <div className="row" style={{marginTop: 12}}>
            <button className="btn" type="submit">{editId ? "Guardar cambios" : "Crear médico"}</button>
            {editId && <button className="btn light" type="button" onClick={cancelar}>Cancelar</button>}
          </div>

          {err && <div className="error">{err}</div>}
          {msg && <div className="ok">{msg}</div>}
        </form>
      </div>

      <div className="card">
        <h3>Listado</h3>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Nombre</th><th>Apellido</th><th>Especialidad</th><th>Matrícula</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {lista.map(m => (
              <tr key={m.id}>
                <td>{m.id}</td>
                <td>{m.nombre}</td>
                <td>{m.apellido}</td>
                <td>{m.especialidad}</td>
                <td>{m.matricula_profesional}</td>
                <td className="row">
                  <button className="btn secondary" onClick={() => empezarEditar(m)}>Editar</button>
                  <button className="btn danger" onClick={() => eliminar(m.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {lista.length === 0 && (
              <tr><td colSpan="6" className="small">Sin datos</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
