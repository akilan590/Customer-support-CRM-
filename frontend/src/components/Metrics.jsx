import { Ticket, Clock3, CheckCircle2, AlertCircle } from "lucide-react";
import { breached } from "../format";
export default function Metrics({ tickets, navigate }) {
  const active = tickets.filter((t) => !t.resolvedAt),
    late = active.filter(breached);

  return (
    <div className="metrics">
      {[
        ["Total tickets", tickets.length, Ticket, "All"],
        ["Active", active.length, Clock3, "Active"],
        ["Resolved", tickets.length - active.length, CheckCircle2, "RESOLVED"],
        ["Escalated", late.length, AlertCircle, "Escalated"],
      ].map(([name, n, Icon, f]) => (
        <button key={name} onClick={() => navigate("Tickets", f)}>
          <Icon />
          {name}
          <b>{n}</b>
        </button>
      ))}
    </div>
  );
}
