import { api } from "../api";
import { label } from "../format";
import useSave from "../useSave";
import { categories, priorities } from "../../../shared/rules";
export default function TicketForm({ admin, people, done }) {
  const { save, busy, alert } = useSave(done);
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    save(() => api.post("/tickets", values));
  }
  return (
    <>
      <h2>New ticket</h2>
      <form onSubmit={submit}>
        {admin && (
          <label>
            Customer
            <select name="customerId" required>
              <option value="">Choose a customer</option>
              {people
                .filter((p) => p.role === "CUSTOMER" && p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.email}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label>
          Subject
          <input required name="subject" minLength={3} maxLength={160} />
        </label>
        <div className="pair">
          <label>
            Category
            <select name="category">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select name="priority" defaultValue="MEDIUM">
              {priorities.map((c) => (
                <option key={c} value={c}>
                  {label(c)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Description
          <textarea rows={6} name="description" maxLength={5000} required />
        </label>

        {alert}
        <button disabled={busy}>Create ticket</button>
      </form>
    </>
  );
}
