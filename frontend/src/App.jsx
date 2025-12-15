import { Routes, Route, NavLink, useNavigate } from "react-router-dom";

import Login from "./Pages/Login.jsx";
import Turnos from "./Pages/Turnos.jsx";
import Pacientes from "./Pages/Pacientes.jsx";
import Medicos from "./Pages/Medicos.jsx";
import Reportes from "./Pages/Reportes.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { clearToken } from "./api.js";

function Layout() {
  const navigate = useNavigate();

  function salir() {
    clearToken();
    navigate("/login", { replace: true });
  }

  return (
    <>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div className="row" style={{ gap: 10 }}>
            <NavLink className="btn light" to="/">Turnos</NavLink>
            <NavLink className="btn light" to="/pacientes">Pacientes</NavLink>
            <NavLink className="btn light" to="/medicos">Médicos</NavLink>
            <NavLink className="btn light" to="/reportes">Reportes</NavLink>
          </div>
          <button className="btn danger" onClick={salir}>Cerrar sesión</button>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<Turnos />} />
        <Route path="/pacientes" element={<Pacientes />} />
        <Route path="/medicos" element={<Medicos />} />
        <Route path="/reportes" element={<Reportes />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      {/* PUBLICO */}
      <Route path="/login" element={<Login />} />

      {/* PRIVADO */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
