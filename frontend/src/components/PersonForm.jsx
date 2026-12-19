import { api } from "../api";
import { label } from "../format";
import useSave from "../useSave";
import { categories } from "../../../shared/rules";
export default function PersonForm({ person, role, tickets, done, view }) {
  const { save, busy, alert } = useSave(done);
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(form);
    const profile = {
      ...values,
      skills: form.getAll("skills"),
      available: role !== "AGENT" || form.has("available"),
    };
    save(() =>
      person
        ? api.patch("/people/" + person.id, {
            ...profile,
            active: form.has("active"),
          })
        : api.post("/people", { ...profile, role }),
    );
  }

  return (
    <>
      <h2>
        {person ? "Edit " : "Add "}
        {role.toLowerCase()}
      </h2>
      <form onSubmit={submit}>
        <label>
          Full name
          <input
            required
            name="name"
            defaultValue={person?.name}
            minLength={2}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            required
            name="email"
            defaultValue={person?.email}
          />
        </label>
        {!person && (
          <label>
            Initial password
            <input
              required
              minLength={10}
              placeholder="At least 10 characters"
              type="password"
              name="password"
            />
          </label>
        )}
        <label>
          Phone
          <input name="phone" defaultValue={person?.phone} />
        </label>
        {role === "AGENT" ? (
          <>
            <h3>Automatic assignment categories</h3>
            {categories.map((c) => (
              <label key={c}>
                <input
                  type="checkbox"
                  name="skills"
                  defaultChecked={person ? person.skills.includes(c) : true}
                  value={c}
                />
                {c}
              </label>
            ))}
            <label>
              <input
                type="checkbox"
                name="available"
                defaultChecked={person?.available ?? true}
              />
              Available for new tickets
            </label>
          </>
        ) : (
          <label>
            Company
            <input name="company" defaultValue={person?.company} />
          </label>
        )}
        {person && (
          <label>
            <input
              type="checkbox"
              name="active"
              defaultChecked={person.active}
            />
            Account enabled
          </label>
        )}

        {alert}
        <button disabled={busy}>Save</button>
      </form>
      {person && (
        <>
          <h3>Ticket history</h3>
          {tickets
            .filter(
              (t) => t.agentId === person.id || t.customerId === person.id,
            )
            .map((t) => (
              <button className="plain" key={t.id} onClick={() => view(t.id)}>
                #{t.id} {t.subject} · {label(t.status)}
              </button>
            ))}
        </>
      )}
    </>
  );
}
