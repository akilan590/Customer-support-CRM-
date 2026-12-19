import { useState } from "react";
import { report } from "./api";
export default function useSave(done) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function save(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      done();
    } catch (e) {
      setError(report(e));
    } finally {
      setBusy(false);
    }
  }
  return { save, busy, alert: error && <p role="alert">{error}</p> };
}
