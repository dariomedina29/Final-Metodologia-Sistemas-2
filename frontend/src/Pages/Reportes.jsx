import { useEffect, useState } from "react";
import { getJSON } from "../api.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function descargarTablaPDF({ titulo, head, body, nombreArchivo }) {
  const doc = new jsPDF({ orientation: "landscape" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 🔹 ENCABEZADO
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Clínica Médica – Sistema de Gestión de Turnos", pageWidth / 2, 15, {
    align: "center",
  });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Fecha de emisión: ${new Date().toLocaleDateString()}`,
    pageWidth - 20,
    22,
    { align: "right" }
  );

  // Línea separadora
  doc.setLineWidth(0.5);
  doc.line(10, 26, pageWidth - 10, 26);

  // 🔹 TÍTULO DEL REPORTE
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(titulo, 14, 35);

  // 🔹 TABLA
  autoTable(doc, {
    startY: 42,
    head: [head],
    body,
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [30, 41, 59], // azul oscuro institucional
      textColor: 255,
      fontStyle: "bold",
      halign: "center",
    },
    bodyStyles: {
      halign: "left",
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
    didDrawPage: (data) => {
      // 🔹 PIE DE PÁGINA
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(
        "Documento generado automáticamente por el sistema",
        14,
        pageHeight - 10
      );
      doc.text(
        `Página ${doc.internal.getNumberOfPages()}`,
        pageWidth - 14,
        pageHeight - 10,
        { align: "right" }
      );
    },
  });

  // 🔹 GUARDAR
  doc.save(nombreArchivo);
}


export default function Reportes() {
  const [detalle, setDetalle] = useState([]);
  const [medPend, setMedPend] = useState([]);
  const [porEsp, setPorEsp] = useState([]);
  const [err, setErr] = useState("");

  async function cargar() {
    setErr("");
    try {
      const [a, b, c] = await Promise.all([
        getJSON("/reportes/turnos-detalle"),
        getJSON("/reportes/medicos-con-pendientes"),
        getJSON("/reportes/turnos-por-especialidad"),
      ]);
      setDetalle(a);
      setMedPend(b);
      setPorEsp(c);
    } catch (e) {
      setErr("Error cargando reportes: " + e.message);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  function pdfTurnosDetalle() {
    try {
      const head = ["ID", "Fecha", "Hora", "Estado", "Paciente", "Médico", "Especialidad"];
      const body = detalle.map((x) => [
        x.id,
        String(x.fecha).slice(0, 10),
        String(x.hora).slice(0, 5),
        x.estado,
        x.paciente,
        x.medico,
        x.especialidad,
      ]);

      descargarTablaPDF({
        titulo: "Reporte - Turnos Detalle (JOIN)",
        head,
        body,
        nombreArchivo: "reporte_turnos_detalle.pdf",
      });
    } catch (e) {
      setErr("No se pudo generar PDF (Turnos Detalle): " + e.message);
    }
  }

  function pdfMedicosPendientes() {
    try {
      const head = ["ID", "Nombre", "Apellido", "Especialidad", "Matrícula"];
      const body = medPend.map((m) => [
        m.id,
        m.nombre,
        m.apellido,
        m.especialidad,
        m.matricula || m.matricula_profesional || "",
      ]);

      descargarTablaPDF({
        titulo: "Reporte - Médicos con turnos pendientes (SUBQUERY)",
        head,
        body,
        nombreArchivo: "reporte_medicos_pendientes.pdf",
      });
    } catch (e) {
      setErr("No se pudo generar PDF (Médicos Pendientes): " + e.message);
    }
  }

  function pdfTurnosPorEspecialidad() {
    try {
      const head = ["Especialidad", "Cantidad"];
      const body = porEsp.map((x) => [
        x.especialidad,
        x.cantidad_turnos ?? x.cantidad ?? "",
      ]);

      descargarTablaPDF({
        titulo: "Reporte - Turnos por Especialidad (GROUP BY)",
        head,
        body,
        nombreArchivo: "reporte_turnos_por_especialidad.pdf",
      });
    } catch (e) {
      setErr("No se pudo generar PDF (Por Especialidad): " + e.message);
    }
  }

  return (
    <>
      <div className="card">
        <h2>Reportes (PDF)</h2>
      
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn light" onClick={cargar}>Recargar</button>

          <button className="btn" onClick={pdfTurnosDetalle} disabled={detalle.length === 0}>
            PDF Turnos Detalle
          </button>

          <button className="btn secondary" onClick={pdfMedicosPendientes} disabled={medPend.length === 0}>
            PDF Médicos Pendientes
          </button>

          <button className="btn secondary" onClick={pdfTurnosPorEspecialidad} disabled={porEsp.length === 0}>
            PDF Turnos por Especialidad
          </button>
        </div>

        {err && (
          <div className="error" style={{ whiteSpace: "pre-line", marginTop: 12 }}>
            {err}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Turnos Detalle</h3>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Fecha</th><th>Hora</th><th>Estado</th><th>Paciente</th><th>Médico</th><th>Especialidad</th>
            </tr>
          </thead>
          <tbody>
            {detalle.map((x) => (
              <tr key={x.id}>
                <td>{x.id}</td>
                <td>{String(x.fecha).slice(0, 10)}</td>
                <td>{String(x.hora).slice(0, 5)}</td>
                <td>{x.estado}</td>
                <td>{x.paciente}</td>
                <td>{x.medico}</td>
                <td>{x.especialidad}</td>
              </tr>
            ))}
            {detalle.length === 0 && <tr><td colSpan="7" className="small">Sin datos</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Médicos con turnos pendientes</h3>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Nombre</th><th>Apellido</th><th>Especialidad</th><th>Matrícula</th>
            </tr>
          </thead>
          <tbody>
            {medPend.map((m) => (
              <tr key={m.id}>
                <td>{m.id}</td>
                <td>{m.nombre}</td>
                <td>{m.apellido}</td>
                <td>{m.especialidad}</td>
                <td>{m.matricula || m.matricula_profesional || ""}</td>
              </tr>
            ))}
            {medPend.length === 0 && <tr><td colSpan="5" className="small">Sin datos</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Turnos por especialidad</h3>
        <table>
          <thead>
            <tr><th>Especialidad</th><th>Cantidad</th></tr>
          </thead>
          <tbody>
            {porEsp.map((x, idx) => (
              <tr key={idx}>
                <td>{x.especialidad}</td>
                <td>{x.cantidad_turnos ?? x.cantidad ?? ""}</td>
              </tr>
            ))}
            {porEsp.length === 0 && <tr><td colSpan="2" className="small">Sin datos</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
