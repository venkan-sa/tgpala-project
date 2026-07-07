# TGPALA Election Portal — Prototype
## welcome
A front-end prototype of the TGPALA Online Election Management System (Department of
Technical Education, Telangana). Built with React + Tailwind. This is a UI/UX
prototype with in-memory mock data (115 colleges, sample members, posts and
nominations) — it demonstrates the full election workflow but has **no backend or
database**, so data resets on every page refresh.

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## What's inside

- `src/TGPALAElectionApp.jsx` — the entire application (all screens, mock data, and
  the election-stage state machine)
- Role switch (Public / Member / Admin) in the top-right lets you explore all three
  perspectives
- Admin → Overview → "Advance to Next Stage" walks the election through its stages:
  Registration → Nomination → Scrutiny → Ballot Ready → Voting → Result Declared

## Turning this into a production system

This prototype covers the front-end only. To go live you'll need:

1. A backend API (Node/Express or Python/Django) implementing the modules described
   in the SRS document (registration approval, scrutiny, ballot generation, secure
   voting, result declaration)
2. A relational database (PostgreSQL/MySQL) using the schema in the SRS's ER diagram
   — critically, the split between `VOTE_LOG` (who voted) and `VOTE` (anonymous
   choice) that preserves ballot secrecy
3. Real authentication (OTP-based two-factor login) in place of the demo's
   "pick a member from the dropdown"
4. Hosting with HTTPS/TLS (Telangana State Data Centre or an approved cloud)

See the accompanying SRS & Design document for full details on each of these.
