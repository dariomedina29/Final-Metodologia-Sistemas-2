import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { postJSON, setToken } from "../api.js";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");

    try {
      const data = await postJSON("/auth/login", { email, password });
      setToken(data.access_token);
      navigate("/", { replace: true }); // va al gestor
    } catch (e2) {
      setErr("Login inválido: " + e2.message);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 520, margin: "40px auto" }}>
      <h2>Iniciar sesión</h2>
      <p className="small">Ingresá con tu usuario para acceder al sistema.</p>

      <form onSubmit={onSubmit}>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@mail.com"
          required
        />

        <label style={{ marginTop: 10 }}>Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="1234"
          required
        />

        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn" type="submit">Entrar</button>
        </div>

        {err && <div className="error" style={{ marginTop: 12 }}>{err}</div>}
      </form>
    </div>
  );
}
