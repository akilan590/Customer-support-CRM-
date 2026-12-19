import Workspace from "../components/Workspace";
export default function CustomerDashboard({ me, tickets, reload }) {
  return (
    <Workspace
      me={me}
      title="Customer portal"
      tickets={tickets}
      reload={reload}
      canCreate
    />
  );
}
