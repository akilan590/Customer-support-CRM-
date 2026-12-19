import Workspace from "../components/Workspace";
import Analytics from "../components/Analytics";
export default function AdminDashboard({ me, tickets, people, reload }) {
  const agents = people.filter((person) => person.role === "AGENT");
  return (
    <Workspace
      me={me}
      title="Administration"
      tickets={tickets}
      people={people}
      reload={reload}
      canCreate
    >
      <Analytics tickets={tickets} agents={agents} />
    </Workspace>
  );
}
