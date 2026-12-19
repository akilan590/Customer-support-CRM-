import { useState } from "react";
import { Search } from "lucide-react";
export default function PeopleTable({ people, role, edit }) {
  const [query, setQuery] = useState("");
  const name = role === "AGENT" ? "agents" : "customers";
  function matches(text) {
    return text.toLowerCase().includes(query.toLowerCase());
  }
  return (
    <section>
      <div className="bar">
        <div className="input">
          <Search />
          <input
            placeholder={"Search " + name}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>{role === "AGENT" ? "Skills" : "Company"}</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {people
              .filter(
                (person) =>
                  person.role === role &&
                  matches(
                    [
                      person.name,
                      person.phone,
                      person.company,
                      person.email,
                    ].join(" "),
                  ),
              )
              .map((person) => (
                <tr key={person.id} onClick={() => edit(person)}>
                  <td>
                    <button className="plain">{person.name}</button>
                  </td>
                  <td>{person.email}</td>
                  <td>{person.phone || "—"}</td>
                  <td>
                    {role === "AGENT"
                      ? person.skills.join(", ") || "Manual assignment"
                      : person.company}
                  </td>
                  <td>
                    {!person.active
                      ? "Disabled"
                      : role === "AGENT" && !person.available
                        ? "Away"
                        : "Active"}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <div className="empty">No {name} to show</div>
    </section>
  );
}
