import Workspace from "../components/Workspace";
export default function AgentDashboard({ me, tickets, reload }) {
  return (
    <Workspace
      me={me}
      title="Agent workspace"
      tickets={tickets}
      reload={reload}
    />
  );
}
