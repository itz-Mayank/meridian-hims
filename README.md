# Meridian Hospital

A responsive HIMS for a fictional hospital in Pune. Work from the patient record through an outpatient visit, inpatient admission, itemised payment and discharge. Use fictional data only. This evaluation build is unsuitable for clinical decisions or real records.

[Open the app](https://meridian-hims-mayank.edgedbuddy1025.chatgpt.site) · [API](https://meridian-hims-mayank.edgedbuddy1025.chatgpt.site/api/records) · [Screenshot walkthrough](WALKTHROUGH.md)

## Review in five minutes

Select **Admin** and use the password in the private submission message. The API link returns 401 until you sign in. The browser uses the same origin for the interface and API.

| Account | Permissions |
| --- | --- |
| admin@meridian.test | Complete workflow, including doctor and bed configuration, consultation and discharge |
| reception@meridian.test | Registration, appointments, admissions, charges and payments. Clinical notes and discharge summaries are withheld. |
| doctor@meridian.test | Dr. Ananya Rao's patients and visits. Can finish assigned consultations. Financial records are withheld. |

1. Register a patient and note the generated MH identifier. Use **Book appointment** from their profile. Choose a doctor, a free half-hour slot and a reason.
2. Open the visit from Appointments or use the dialog shown immediately after booking. Confirm and check in if desired. Enter consultation details and complete the visit.
3. Choose **Admit patient**, select a bed and enter an observation reason. Check that the bed shows as occupied under Beds.
4. Open the admission bill. Add Room / bed and Lab charges. Try **Discharge** to see the balance block.
5. Record part of the balance, then the remainder. Confirm discharge with a summary, advice and follow-up. Check the admission history and the same bed under Beds.

## Run locally

Use Node 22.13 or newer with npm. The application uses React, TypeScript, Vinext, Cloudflare Workers and D1. Drizzle Kit owns the schema migrations. Zod validates JSON input. Local Wrangler uses persistent SQLite under `.wrangler/state`.

From a fresh clone, run the following in order.

```sh
npm ci
node scripts/init-demo.mjs
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_chunky_the_hood.sql
npm start -- --port 8787
```

Open http://127.0.0.1:8787. The init script creates a private `.dev.vars` with three random passwords and refuses to overwrite it. Alternatively copy `.env.example` to `.dev.vars` and supply unique values of at least 12 characters for ADMIN_PASSWORD, RECEPTION_PASSWORD and DOCTOR_PASSWORD. Apply each migration once. After initial setup use `npm run dev` for hot reload.

The first well-formed sign-in request seeds the shared demo in a transactional batch. The seed includes 96 fictional patients, six doctors, 40 beds, two weeks of visits and a mix of billing states. Passwords initialize new accounts only. Updating an environment variable after seeding does not change stored hashes. Local and hosted databases are separate.

## Tests

With the built local server running, use a second terminal.

```sh
node --test scripts/workflow.test.mjs
```

The integration test writes fictional records. Use a local test database. It checks authentication, input validation, role restrictions, doctor assignment, booking and bed conflicts, partial payments, concurrent settlement, discharge and logout. To reproduce the pictures on a fresh local database install Python Playwright and its Chromium runtime and run `python scripts/walkthrough.py` before running the integration test. Screenshots are saved under docs.

## Architecture and invariants

- The React shell fetches one role-filtered snapshot. The API checks the session and role independently of navigation. PBKDF2-SHA256 uses a random per-user salt and 100,000 iterations. A random eight-hour HttpOnly SameSite=Strict cookie references a hashed server-side session. HTTPS adds Secure. Logout deletes the session. JSON writes check the browser Origin when present.
- Patient primary keys map deterministically to UHIDs. A visit stores the selected doctor's department at booking. A partial unique index protects each doctor and patient slot until cancellation. Clinical documentation and visit completion are one batch.
- A bed stores ward, room, number and housekeeping state. Occupancy derives from active admissions. Partial unique indexes permit one active stay per bed and patient. An occupied bed cannot be edited.
- Each admission owns exactly one implicit invoice. Its ID is the admission ID. Amounts are integer paise. Each charge contributes quantity times unit price. The MVP applies no discount or tax, so the subtotal equals the grand total. Sample rates in app/model.ts can be edited per line.
- Payment and discharge check live totals inside the write statement. A discharge requires a nonempty settled bill and a valid stay date. D1 commits the summary and status change together. Releasing the active row releases the bed. There is no override.

## HTTP API

All paths start with `/api/`. Send JSON for POST requests and include the session cookie. Successful creates return an id where relevant. Reload records after changes. Errors contain an error string. Expect 401 for no session, 403 for role restrictions, 409 for workflow conflicts and 422 for invalid fields.

| Method and path | JSON fields or result |
| --- | --- |
| POST login | email, password |
| POST logout | empty object |
| GET records | user, patients, doctors, visits, consults, admissions, beds, charges, payments, discharges |
| POST patient | optional id for update, name, age, gender, phone, address, emergency |
| POST doctor | optional id, name, department, speciality, start, end |
| POST booking | patient, doctor, at, reason |
| POST status | id, status (Confirmed, Checked-in or Cancelled) |
| POST consult | visit, diagnosis, symptoms, notes, advice, prescription as a string array |
| POST bed | optional id, ward, room, number, state (Available, Cleaning or Maintenance) |
| POST admit | patient, doctor, bed, at, reason |
| POST charge | bill, category, label, rate in paise, qty |
| POST payment | bill, amount in paise, mode, reference |
| POST discharge | bill, at, diagnosis, summary, advice, followup |

Use numeric IDs and local IST times in YYYY-MM-DDTHH:mm format. Availability uses HH:mm. The interface displays rupees.

## Deployment

This app uses OpenAI Sites with a Cloudflare Worker and a D1 binding named DB. For a new instance, register a fresh server-backed Site, use its own project_id in .openai/hosting.json, keep the DB binding and configure the three runtime secrets before first login. Run the build, commit the migration and Drizzle metadata, then publish the Worker and client assets through Sites. The hosting workflow applies pending schema migrations. Enable public access for a reviewer instance and verify an anonymous records request is rejected. Never publish .dev.vars, local database files or personal credentials.

## Scope and credits

This single-hospital demo assumes fixed daily availability and IST, permits same-day retrospective bookings, and allows direct admission or completion without check-in. Bed charges are entered manually. New doctor profiles do not automatically receive login accounts. Dashboard history is anchored to the first seed date. Use refresh to see other users' changes. The snapshot approach is intended for a small evaluation dataset. A real deployment would require pagination, audit trails, rate limits, identity provisioning, backups, privacy review and clinical validation. No payment gateway or external patient services are used.

OpenAI Codex assisted with implementation, tests, the original vector illustration and documentation. The project uses the OpenAI Sites Vinext starter, React, Drizzle, Zod, Lucide React and Recharts. Playwright generates the walkthrough from the application. Dependency versions are pinned in package-lock.json.
