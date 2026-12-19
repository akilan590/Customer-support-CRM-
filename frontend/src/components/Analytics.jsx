import { breached } from "../format";
export default function Analytics({ tickets, agents }) {
  function average(key) {
    const values = tickets
      .filter((t) => t[key])
      .map((t) => +new Date(t[key]) - +new Date(t.createdAt));
    if (!values.length) return "—";
    const minutes = values.reduce((a, b) => a + b, 0) / values.length / 60000;
    return minutes < 1
      ? "<1 min"
      : minutes < 60
        ? Math.round(minutes) + " min"
        : (minutes / 60).toFixed(1) + " h";
  }
  const closed = tickets.filter((t) => t.resolvedAt);
  return (
    <div className="analytics">
      <section>
        <h2>Service performance</h2>
        <p>
          Avg. first response <b>{average("respondedAt")}</b>
        </p>
        <p>
          Avg. resolution <b>{average("resolvedAt")}</b>
        </p>
        <p>
          SLA met · resolved{" "}
          <b>
            {closed.length
              ? Math.round(
                  (closed.filter((t) => !breached(t)).length * 100) /
                    closed.length,
                ) + "%"
              : "—"}
          </b>
        </p>
      </section>
      <section>
        <h2>Agent workload</h2>
        {!agents.length && <p>Add an agent to start assigning tickets.</p>}
        {agents.map((a) => (
          <p key={a.id}>
            {a.name}{" "}
            <b>
              {
                tickets.filter((t) => t.agentId === a.id && !t.resolvedAt)
                  .length
              }{" "}
              active
            </b>
          </p>
        ))}
      </section>
    </div>
  );
}
