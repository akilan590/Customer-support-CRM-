import {
  LayoutDashboard,
  Ticket,
  Contact,
  Users,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import Brand from "./Brand";
import { api } from "../api";
import { label } from "../format";
const initials = (name) =>
  name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export default function Sidebar({ me, page, menu, navigate }) {
  const admin = me.role === "ADMIN";
  const pages = [
    ["Overview", LayoutDashboard],
    ["Tickets", Ticket],
    ...(admin
      ? [
          ["Customers", Contact],
          ["Agents", Users],
        ]
      : []),
  ];

  return (
    <aside className={menu ? "show" : ""}>
      <Brand />
      <nav>
        {pages.map(([name, Icon]) => (
          <button
            className={page === name ? "selected" : ""}
            key={name}
            onClick={() => navigate(name)}
          >
            <Icon />
            {name}
          </button>
        ))}
        {!admin && (
          <a
            className="adminLink"
            href="/?admin"
            target="_blank"
            rel="noopener"
          >
            <ShieldCheck />
            Admin sign in
          </a>
        )}
      </nav>
      <div className="account">
        <i>{initials(me.name)}</i>
        <div>
          {me.name}
          <small>{label(me.role)}</small>
        </div>
        <button
          aria-label="Sign out"
          title="Sign out"
          onClick={async () => {
            try {
              await api.post("/logout");
            } finally {
              sessionStorage.clear();
              location.reload();
            }
          }}
        >
          <LogOut />
        </button>
      </div>
    </aside>
  );
}
