import { useState } from "react";
import { Search, ArrowRight } from "lucide-react";
import { statuses, priorities } from "../../../shared/rules";
import { label, date, breached } from "../format";

export default function TicketTable({
  tickets,
  me,
  view,
  overview,
  initialStatus,
  navigate,
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(initialStatus);
  const [priority, setPriority] = useState("All priorities");
  function matches(ticket) {
    if (priority !== "All priorities" && ticket.priority !== priority)
      return false;
    if (filter === "Active" && ticket.resolvedAt) return false;
    if (filter === "Escalated" && (ticket.resolvedAt || !breached(ticket)))
      return false;
    if (statuses.includes(filter) && filter !== ticket.status) return false;
    const text = [
      ticket.subject,
      ticket.customer.name,
      ticket.agent?.name,
      ticket.category,
      "#" + ticket.id,
    ].join(" ");
    return text.toLowerCase().includes(query.toLowerCase());
  }
  const rows = overview ? tickets.slice(0, 6) : tickets.filter(matches);
  return (
    <section>
      <div className="bar">
        {overview ? (
          <>
            <h2>Recent tickets</h2>
            <button className="plain" onClick={() => navigate("Tickets")}>
              View all <ArrowRight />
            </button>
          </>
        ) : (
          <>
            <div className="input">
              <Search />
              <input
                placeholder="Search tickets"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <select
              aria-label="Status"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {["All", "Active", ...statuses, "Escalated"].map((s) => (
                <option key={s} value={s}>
                  {s === "All" ? "All statuses" : label(s)}
                </option>
              ))}
            </select>
            <select
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {["All priorities", ...priorities].map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Ticket</th>
              {me.role !== "CUSTOMER" && <th>Customer</th>}
              <th>Status</th>
              <th>Priority</th>
              <th>Agent</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((ticket) => (
              <tr key={ticket.id} onClick={() => view(ticket.id)}>
                <td>
                  <button className="plain subject">{ticket.subject}</button>
                  <small>
                    #{ticket.id} · {ticket.category}{" "}
                    {breached(ticket) && " · SLA missed"}
                  </small>
                </td>
                {me.role !== "CUSTOMER" && <td>{ticket.customer.name}</td>}
                <td>
                  <span className={ticket.status}>{label(ticket.status)}</span>
                </td>
                <td className={ticket.priority}>● {label(ticket.priority)}</td>
                <td>{ticket.agent?.name || "Unassigned"}</td>
                <td>{date(ticket.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="empty">No tickets to show</div>
    </section>
  );
}
