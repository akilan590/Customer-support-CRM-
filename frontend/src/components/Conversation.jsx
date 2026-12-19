import { useState } from "react";
import { api } from "../api";
import { label, date, breached } from "../format";
import { statuses } from "../../../shared/rules";
import useSave from "../useSave";
export default function Conversation({ ticket, me, people, reload }) {
  const { save, busy, alert } = useSave(reload);
  const path = "/tickets/" + ticket.id;
  const staff = me.role !== "CUSTOMER";
  const [internal, setInternal] = useState(false);
  function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    save(async () => {
      await api.post(
        path + (ticket.resolvedAt ? "/feedback" : "/messages"),
        ticket.resolvedAt
          ? { ...values, rating: Number(values.rating) }
          : { ...values, internal },
      );
      form.reset();
      setInternal(false);
    });
  }
  return (
    <>
      <small>
        #{ticket.id} · {ticket.category} · {label(ticket.priority)} priority
      </small>
      <h2>{ticket.subject}</h2>
      <div className="pair">
        <label>
          Status
          {staff && !ticket.resolvedAt ? (
            <select
              disabled={busy}
              value={ticket.status}
              onChange={(e) =>
                save(() => api.patch(path, { status: e.target.value }))
              }
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </select>
          ) : (
            <p>{label(ticket.status)}</p>
          )}
        </label>
        <label>
          Agent
          {me.role === "ADMIN" && !ticket.resolvedAt ? (
            <select
              disabled={busy}
              value={ticket.agentId || ""}
              onChange={(e) =>
                save(() =>
                  api.patch(path, { agentId: Number(e.target.value) || null }),
                )
              }
            >
              <option value="">Unassigned</option>
              {people
                .filter(
                  (a) =>
                    a.role === "AGENT" && (a.active || a.id === ticket.agentId),
                )
                .map((a) => (
                  <option key={a.id} value={a.id} disabled={!a.active}>
                    {a.name}
                    {!a.active ? " (disabled)" : !a.available ? " (away)" : ""}
                  </option>
                ))}
            </select>
          ) : (
            <p>{ticket.agent?.name || "Unassigned"}</p>
          )}
        </label>
      </div>
      <p>
        Reply due {date(ticket.responseDue)}{" "}
        {ticket.respondedAt ? "✓ replied" : ""}
        <br />
        Resolution due {date(ticket.resolutionDue)}{" "}
        {breached(ticket) && <strong className="HIGH"> · SLA missed</strong>}
      </p>
      {alert}
      <div className="message">
        <b>{ticket.customer.name}</b>
        <small>{date(ticket.createdAt)}</small>
        <div>{ticket.description}</div>
      </div>
      {ticket.messages.map((m) => (
        <div className={m.internal ? "message note" : "message"} key={m.id}>
          <b>
            {m.author.name} ·{" "}
            {m.internal ? "Internal note" : label(m.author.role)}
          </b>
          <small>{date(m.createdAt)}</small>
          <div>{m.body}</div>
        </div>
      ))}
      {!ticket.resolvedAt ? (
        <form onSubmit={submit}>
          {staff && (
            <label>
              <input
                type="checkbox"
                checked={internal}
                onChange={(e) => setInternal(e.target.checked)}
              />
              Private internal note
            </label>
          )}
          <textarea
            required
            name="body"
            rows={4}
            maxLength={5000}
            placeholder={
              internal ? "Visible to staff only" : "Write a public reply…"
            }
          />
          <button disabled={busy}>
            {internal ? "Save note" : "Send reply"}
          </button>
        </form>
      ) : ticket.rating ? (
        <p>
          Customer rating · {ticket.rating}/5
          <br />
          {ticket.feedback}
        </p>
      ) : (
        !staff && (
          <form onSubmit={submit}>
            <label>
              How was your support?
              <select name="rating">
                {[5, 4, 3, 2, 1].map((i) => (
                  <option key={i} value={i}>
                    {i} / 5
                  </option>
                ))}
              </select>
            </label>
            <textarea
              name="feedback"
              placeholder="Any comments?"
              maxLength={1000}
            />
            <button disabled={busy}>Submit feedback</button>
          </form>
        )
      )}
    </>
  );
}
