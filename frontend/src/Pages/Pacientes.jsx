import { useEffect, useState } from "react";
import { getJSON, postJSON, putJSON, del } from "../api.js";

function validar(p) {
  if (!p.nombre || p.nombre.trim().length < 2) return "Nombre inválido";
  if (!p.apellido || p.apellido.trim().length < 2) return "Apellido inválido";
  if (!/^\d{7,8}$/.test(p.dni || "")) return "DNI inválido (7 u 8 números)";
  if (!p.fecha_nacimiento) return "Fecha de nacimiento requerida";
  if (!p.obra_social || p.obra_social.trim().length < 2) return "Obra social requerida";
  return null;
}

export default function Pacientes() {
  const empty = { nombre:"", apellido:"", dni:"", fecha_nacimiento:"", obra_social:"" };
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function cargar() {
    setErr(""); setMsg("");
    try {
      const data = await getJSON("/pacientes");
      setLista(data);
    } catch(e) {
      setErr("Error cargando pacientes: " + e.message);
    }
  }

  useEffect(() => { cargar(); }, []);

  function onChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function empezarEditar(p) {
    setEditId(p.id);
    setForm({
      nombre: p.nombre ?? "",
      apellido: p.apellido ?? "",
      dni: String(p.dni ?? ""),
      fecha_nacimiento: (p.fecha_nacimiento ?? "").slice(0,10),
      obra_social: p.obra_social ?? "",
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
        await putJSON(`/pacientes/${editId}`, form);
        setMsg("Paciente actualizado ✅");
      } else {
        await postJSON("/pacientes", form);
        setMsg("Paciente creado ✅");
      }
      cancelar();
      await cargar();
    } catch(e2) {
      setErr("No se pudo guardar: " + e2.message);
    }
  }

  async function eliminar(id) {
    if (!confirm("¿Eliminar paciente?")) return;
    setErr(""); setMsg("");
    try {
      await del(`/pacientes/${id}`);
      setMsg("Paciente eliminado ✅");
      await cargar();
    } catch(e) {
      setErr("No se pudo eliminar: " + e.message);
    }
  }

  return (
    <>
      <div className="card">
        <h2>Pacientes</h2>
        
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
              <label>DNI</label>
              <input name="dni" value={form.dni} onChange={onChange} />
            </div>
            <div>
              <label>Fecha de nacimiento</label>
              <input type="date" name="fecha_nacimiento" value={form.fecha_nacimiento} onChange={onChange} />
            </div>
            <div style={{gridColumn:"1 / -1"}}>
              <label>Obra social</label>
              <input name="obra_social" value={form.obra_social} onChange={onChange} />
            </div>
          </div>

          <div className="row" style={{marginTop: 12}}>
            <button className="btn" type="submit">{editId ? "Guardar cambios" : "Crear paciente"}</button>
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
              <th>ID</th><th>Nombre</th><th>Apellido</th><th>DNI</th><th>Obra social</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {lista.map(p => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.nombre}</td>
                <td>{p.apellido}</td>
                <td>{p.dni}</td>
                <td>{p.obra_social}</td>
                <td className="row">
                  <button className="btn secondary" onClick={() => empezarEditar(p)}>Editar</button>
                  <button className="btn danger" onClick={() => eliminar(p.id)}>Eliminar</button>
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
