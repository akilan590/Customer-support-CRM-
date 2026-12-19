import concurrently from "concurrently";

const url = "http://127.0.0.1:5173";

async function crmIsRunning() {
  const options = { signal: AbortSignal.timeout(3000), redirect: "error" };
  try {
    const page = await fetch(url, options);
    if (!(await page.text()).includes("<title>Customer Support CRM</title>")) {
      return false;
    }
    // The CRM requires a session for /api/me. No credentials are sent.
    const api = await fetch(url + "/api/me", options);
    return api.status === 401 && (await api.json()).message === "Please sign in again.";
  } catch {
    return false;
  }
}

if (await crmIsRunning()) {
  console.log("Customer Support CRM is already running. Open " + url);
} else {
  const { result } = concurrently(["npm run api", "vite frontend"], {
    killOthers: ["success", "failure"],
  });
  await result.catch(() => {
    process.exitCode = 1;
  });
}
