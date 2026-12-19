import { useState } from "react";
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import Brand from "../components/Brand";
import { api, report } from "../api";
export default function Login({ adminLogin }) {
  const [register, setRegister] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (register) await api.post("/register", values);
      const { token } = (await api.post("/login", values)).data;
      if (adminLogin) {
        const profile = await api.get("/me", {
          headers: { Authorization: "Bearer " + token },
        });
        if (profile.data.role !== "ADMIN") {
          setError("This account does not have administrator access.");
          setBusy(false);
          return;
        }
      }
      sessionStorage.token = token;
      location.replace("/");
    } catch (e) {
      setError(report(e));
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <Brand />
      <div className="entry">
        <form onSubmit={submit}>
          <h1>
            {adminLogin
              ? "Admin sign in"
              : register
                ? "Create your account"
                : "Welcome back"}
          </h1>
          <p>
            {adminLogin
              ? "Use your administrator account to manage the CRM."
              : register
                ? "Register to request and track support."
                : "Sign in to your support workspace."}
          </p>
          <div className="portals">
            <a href="/" aria-current={!adminLogin ? "page" : undefined}>
              Customer / Agent
            </a>
            <a href="/?admin" aria-current={adminLogin ? "page" : undefined}>
              <ShieldCheck /> Admin
            </a>
          </div>
          {register && (
            <label>
              Full name
              <div className="input">
                <UserRound />
                <input
                  required
                  name="name"
                  placeholder="Your name"
                  minLength={2}
                />
              </div>
            </label>
          )}
          <label>
            Email address
            <div className="input">
              <Mail />
              <input
                required
                type="email"
                name="email"
                autoComplete="email"
                defaultValue={adminLogin ? "admin@crm.local" : ""}
                placeholder="you@company.com"
              />
            </div>
          </label>
          <label>
            Password
            <div className="input">
              <LockKeyhole />
              <input
                name="password"
                required
                type={visible ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 10 : 1}
                placeholder={
                  register ? "At least 10 characters" : "Enter your password"
                }
              />
              <button
                className="plain"
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {error && <div role="alert">{error}</div>}
          <button disabled={busy}>
            {adminLogin
              ? "Sign in as admin"
              : register
                ? "Create account"
                : "Sign in"}
            <ArrowRight />
          </button>
          {!adminLogin && (
            <footer>
              {register ? "Already registered?" : "New customer?"}{" "}
              <button
                type="button"
                className="plain"
                onClick={() => {
                  setRegister(!register);
                  setError("");
                }}
              >
                {register ? "Sign in" : "Create an account"}
              </button>
            </footer>
          )}
        </form>
        <div className="art" aria-hidden="true">
          <img src="/support.svg" />
        </div>
      </div>
    </main>
  );
}
