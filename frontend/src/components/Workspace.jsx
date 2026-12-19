import { useState, useEffect } from "react";
import { Menu, Plus, X } from "lucide-react";
import { api, report } from "../api";
import Sidebar from "./Sidebar";
import Metrics from "./Metrics";
import PeopleTable from "./PeopleTable";
import TicketTable from "./TicketTable";
import Conversation from "./Conversation";
import TicketForm from "./TicketForm";
import PersonForm from "./PersonForm";

export default function Workspace({
  me,
  title,
  tickets,
  people = [],
  canCreate = false,
  reload,
  children,
}) {
  const [page, setPage] = useState("Overview");
  const [status, setStatus] = useState("All");
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");
  const overview = page === "Overview";
  const directory = page === "Customers" || page === "Agents";
  const role = page === "Customers" ? "CUSTOMER" : "AGENT";
  const ticketId = dialog?.ticketId;

  function navigate(name, filter = "All") {
    setPage(name);
    setStatus(filter);
    setMenu(false);
  }
  function close() {
    setDialog(null);
    setTicket(null);
    setMenu(false);
    setError("");
  }
  function saved() {
    close();
    reload();
  }
  function view(id) {
    setDialog({ ticketId: id });
  }

  // Refresh an open conversation whenever a new ticket list arrives.
  useEffect(() => {
    if (!ticketId) return;
    let cancelled = false;
    async function loadTicket() {
      try {
        const result = await api.get("/tickets/" + ticketId);
        if (!cancelled) setTicket(result.data);
      } catch (error) {
        if (cancelled) return;
        close();
        setError(report(error));
      }
    }
    loadTicket();
    return () => {
      cancelled = true;
    };
  }, [ticketId, tickets]);

  function dialogContent() {
    if (ticketId) {
      if (!ticket) return <p>Loading ticket…</p>;
      return (
        <Conversation ticket={ticket} me={me} people={people} reload={reload} />
      );
    }
    if (directory)
      return (
        <PersonForm
          role={role}
          person={dialog.person}
          tickets={tickets}
          view={view}
          done={saved}
        />
      );
    return (
      <TicketForm admin={me.role === "ADMIN"} people={people} done={saved} />
    );
  }

  return (
    <div className="shell">
      <Sidebar me={me} page={page} menu={menu} navigate={navigate} />
      <main className="work">
        <header>
          <button
            className="mobile plain"
            onClick={() => setMenu(true)}
            aria-label="Menu"
          >
            <Menu />
          </button>
          <div>
            <small>{title}</small>
            <h1>{page}</h1>
          </div>
          {canCreate && (
            <button onClick={() => setDialog({})}>
              <Plus />
              {directory ? "Add " + role.toLowerCase() : "New ticket"}
            </button>
          )}
        </header>
        {error && <p role="alert">{error}</p>}
        {overview && (
          <>
            <Metrics tickets={tickets} navigate={navigate} />
            {children}
          </>
        )}
        {directory ? (
          <PeopleTable
            key={page}
            people={people}
            role={role}
            edit={(person) => setDialog({ person })}
          />
        ) : (
          <TicketTable
            key={page}
            tickets={tickets}
            me={me}
            view={view}
            overview={overview}
            initialStatus={status}
            navigate={navigate}
          />
        )}
      </main>
      {(menu || dialog) && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          {dialog && (
            <article role="dialog" aria-modal="true">
              <button
                className="close plain"
                aria-label="Close"
                onClick={close}
              >
                <X />
              </button>
              {dialogContent()}
            </article>
          )}
        </div>
      )}
    </div>
  );
}
