# Customer Support CRM

## Start on this PC

Double-click **start-crm.cmd** after a restart. Keep its terminal open and visit [the CRM](http://127.0.0.1:4000). Only one instance can use port 4000. The script starts this project's PostgreSQL 19 cluster on loopback port 55432 if needed. Ctrl+C stops Express. To stop this database separately, run the following from the project folder in PowerShell.

```powershell
& 'C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe' -D .pgdata stop
```

Use ADMIN_EMAIL and ADMIN_PASSWORD in the local .env for the first administrator. The password is hashed in PostgreSQL on first startup. Editing .env later does not reset it. Keep .env, .pgdata and logs private. Back up PostgreSQL before moving the project.

## Demonstration

1. Sign in as admin. Under Agents, add a support agent, set their initial password and choose categories. Availability controls automatic assignment. Disabling an account revokes its existing tokens. Reassign any outstanding tickets manually.
2. In a separate browser window register a customer, then create a ticket matching an available agent's category. Existing unassigned tickets can be assigned manually from Tickets.
3. Sign in as that agent in another browser session. Open the assigned ticket, change its status and add a private note. The customer can only see public replies. Send a public reply before resolving. Resolution is final.
4. Submit a rating and optional comment from the customer session. Review the admin overview. Click Escalated to see active tickets that missed a deadline.

## How the code works

The frontend uses React with JavaScript, JSX and plain CSS. Vite builds the browser files. The backend uses TypeScript and imports the same JavaScript category and SLA rules as the frontend.

- **backend/prisma/schema.prisma** defines users, tickets and messages. Each ticket has a customer and optionally an agent. The numeric database ID is its unique ticket number. Gaps are normal.
- **backend/src/server.ts** starts Express, Socket.IO and the minute-by-minute SLA check. **backend/src/app.ts** mounts routes and handles errors. **backend/src/core.ts** shares Prisma and validation helpers.
- **backend/src/auth.ts** hashes passwords with bcrypt. Sign-in creates an eight-hour JWT. Every protected request checks the user and session version in PostgreSQL. Signing out invalidates all sessions for that account.
- **backend/src/tickets.ts** uses the signed-in identity to restrict database queries. It filters internal notes before sending results. A PostgreSQL transaction queues simultaneous assignments, then chooses the available matching agent with the fewest unresolved tickets. Ties go to the lowest agent ID. Without a match the ticket stays unassigned.
- **backend/src/events.ts** sends refresh signals to affected sessions. The browser fetches the data through the same protected API. **backend/src/sla.ts** persists missed deadlines, including replies or resolutions recorded late between checks.
- **shared/rules.js** sets continuous hours to first public staff reply and resolution. Low gets 24/96, medium 8/48, high 4/24 and urgent 1/8. Waiting does not pause time. Escalations appear in the app only.

## Explaining the React frontend

Start in **frontend/src** and follow one ticket through the app.

1. **main.jsx** starts React and loads **style.css**. **App.jsx** shows the login page or asks the server who is signed in. The server decides which records the user can access.
2. **pages/** contains Login, AdminDashboard, AgentDashboard and CustomerDashboard. Each dashboard sets the title and available actions. Admins also see performance and workload figures.
3. **components/Workspace.jsx** brings together the sidebar, ticket counts and tables. Clicking a ticket opens **Conversation.jsx**. Search and filters belong to **TicketTable.jsx**.
4. A customer submits **TicketForm.jsx**. The form uses **api.js** to send the request through Axios. The backend assigns an agent and saves the ticket. Socket.IO signals the dashboards to reload their data.
5. **useSave.jsx** handles errors and prevents duplicate submissions while a form is saving. **format.js** formats dates and status labels and checks deadlines.

In React, `useState` remembers values such as the selected page. `useEffect` runs work such as connecting to Socket.IO or fetching the selected conversation.

The project uses one **package.json** at the repository root. Run npm commands there.

## Development and tests

Use a recent Node.js installation and PostgreSQL. This workspace already has dependencies and a migrated database. On a fresh checkout, create an empty PostgreSQL database, copy .env.example to .env and supply its connection URL, a random signing secret and unique admin credentials. Generate a secret with `node -p "require('crypto').randomBytes(32).toString('hex')"`. Run these commands from the repository root.

```powershell
npm.cmd ci
npm.cmd run db:setup
npm.cmd run build
npm.cmd run api
```

For frontend development use `npm.cmd run dev` instead of running the API separately. Both commands automatically start the existing local Windows database on port 55432 via **backend/start-db.js**. Other database installations must already be running. Vite proxies API and Socket.IO traffic on http://127.0.0.1:5173. Restart for backend edits. Rebuild after frontend edits before using the launcher.

Run `npm.cmd test` with a migrated development database. **backend/tests/crm.test.ts** starts a temporary HTTP server, creates unique test accounts and tickets, checks access control, assignment, messaging, live updates, deadlines, feedback and revocation, then removes the test records. Tests consume sequence numbers.

This is a local demonstration setup. Before public deployment use HTTPS, a dedicated least-privilege database role, managed secrets, backups and production rate limits. The dashboard loads the visible ticket list in memory, so add server pagination and aggregate queries for large datasets.

