import { useState, useEffect } from "react";
import { io } from "socket.io-client";
import { api, report } from "./api";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import AgentDashboard from "./pages/AgentDashboard";
import CustomerDashboard from "./pages/CustomerDashboard";

export default function App() {
  const adminLogin = new URLSearchParams(location.search).has("admin");
  const token = sessionStorage.token;
  const [me, setMe] = useState(null);
  const [people, setPeople] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState("");

  async function reload() {
    try {
      const user = (await api.get("/me")).data;
      const list = (await api.get("/tickets")).data;
      if (user.role === "ADMIN") setPeople((await api.get("/people")).data);
      setTickets(list);
      setMe(user);
      setError("");
    } catch (error) {
      setError(report(error));
    }
  }

  useEffect(() => {
    if (!token || adminLogin) return;
    reload();
    const socket = io({ auth: { token } });
    socket.on("refresh", reload);
    socket.io.on("reconnect", reload);
    const timer = setInterval(reload, 60000);
    return () => {
      socket.disconnect();
      clearInterval(timer);
    };
  }, [token, adminLogin]);

  if (!token || adminLogin) return <Login adminLogin={adminLogin} />;
  if (!me) return <p>{error || "Connecting…"}</p>;
  function dashboard() {
    if (me.role === "ADMIN")
      return (
        <AdminDashboard
          me={me}
          tickets={tickets}
          people={people}
          reload={reload}
        />
      );
    if (me.role === "AGENT")
      return <AgentDashboard me={me} tickets={tickets} reload={reload} />;
    return <CustomerDashboard me={me} tickets={tickets} reload={reload} />;
  }
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {dashboard()}
    </>
  );
}
