import { env } from "cloudflare:workers";
import { z } from "zod";
import { seed, sha, digest } from "@/db/seed";
import { day, modes, now, prices, slots, states } from "@/app/model";
import type { Staff } from "@/app/model";

class Problem extends Error {
  constructor(
    public status: number,
    msg: string,
  ) {
    super(msg);
  }
}
function ensure(ok: unknown, message: string, status = 409): asserts ok {
  if (!ok) throw new Problem(status, message);
}
const str = z.string().trim().min(1).max(250);
const note = str.max(2000);
const id = z.number().int().positive().safe();
const clock = str.refine(
  (x) => slots.includes(x),
  "Choose a half-hour boundary",
);
const datetime = str.refine(
  (x) =>
    /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x) &&
    Number.isFinite(Date.parse(x + "Z")) &&
    new Date(x + "Z").toISOString().slice(0, 16) === x,
  "Invalid date or time",
);
const phone = str.regex(/^\+?[0-9][0-9 -]{6,17}[0-9]$/, "Check phone number");
const amount = id.max(1000000000);
const ttl = 8 * 3600;
const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers });
async function handle(req: Request) {
  const url = new URL(req.url),
    op = url.pathname.split("/").pop();
  const db = env.DB;
  ensure(db, "Storage unavailable", 503);
  const q = (sql: string, ...args: (string | number)[]) =>
    db.prepare(sql).bind(...args);
  const token = req.headers
    .get("cookie")
    ?.match(/(?:^|; *)mh=([a-f0-9-]{36})/)?.[1];
  const hash = await sha(token || "");
  const cookie = (value: string) =>
    Response.json(
      { ok: true },
      {
        headers: {
          ...headers,
          "Set-Cookie":
            "mh=" +
            value +
            "; Path=/; Max-Age=" +
            (value ? ttl : 0) +
            "; HttpOnly; SameSite=Strict" +
            (url.protocol === "https:" ? "; Secure" : ""),
        },
      },
    );
  let input: unknown;
  if (req.method === "POST") {
    ensure(
      !req.headers.has("origin") || req.headers.get("origin") === url.origin,
      "Origin mismatch",
      403,
    );
    ensure(
      req.headers.get("content-type")?.split(";")[0] === "application/json",
      "JSON required",
      415,
    );
    const raw = await req.text();
    ensure(raw.length < 32000, "Request too large", 413);
    try {
      input = JSON.parse(raw);
    } catch {
      throw new Problem(400, "Invalid JSON");
    }
    if (op === "login") {
      const x = z
        .object({ email: str.email(), password: z.string().min(1).max(256) })
        .parse(input);
      await seed(db, env as unknown as Record<string, string>);
      const u = await q(
        "SELECT id,digest FROM users WHERE email=?",
        x.email.toLowerCase(),
      ).first<{ id: number; digest: string }>();
      const test = await digest(x.password, u?.digest.split(".")[0]);
      ensure(u && u.digest === test, "Incorrect email or password.", 401);
      const value = crypto.randomUUID();
      await db.batch([
        q("DELETE FROM sessions WHERE expires<=? OR hash=?", Date.now(), hash),
        q(
          "INSERT INTO sessions VALUES(?,?,?)",
          await sha(value),
          u.id,
          Date.now() + ttl * 1000,
        ),
      ]);
      return cookie(value);
    }
    if (op === "logout") {
      await q("DELETE FROM sessions WHERE hash=?", hash).run();
      return cookie("");
    }
  }
  const user =
    token &&
    (await q(
      "SELECT name,role,email,doctor FROM users JOIN sessions ON users.id=sessions.user WHERE hash=? AND expires>?",
      hash,
      Date.now(),
    ).first<Staff>());
  ensure(user, "Sign in to continue.", 401);
  const clinician = user.role === "Doctor",
    admin = user.role === "Admin";
  if (req.method === "GET") {
    if (op !== "records") return json({ error: "Unknown resource" }, 404);
    const tables = [
      "patients",
      "doctors",
      "visits",
      "consults",
      "beds",
      "admissions",
      "charges",
      "payments",
      "discharges",
    ];
    const filters: Record<string, string> = clinician
      ? {
          patients:
            "id IN (SELECT patient FROM visits WHERE doctor=?1 UNION SELECT patient FROM admissions WHERE doctor=?1)",
          visits: "doctor=?1",
          consults: "visit IN (SELECT id FROM visits WHERE doctor=?1)",
          admissions: "doctor=?1",
          charges: "0",
          payments: "0",
          discharges: "bill IN (SELECT id FROM admissions WHERE doctor=?1)",
        }
      : user.role === "Reception"
        ? { consults: "0", discharges: "0" }
        : {};
    const result = await db.batch(
      tables.map((t) => {
        const where = filters[t];
        return q(
          "SELECT * FROM " +
            t +
            (where ? " WHERE " + where : "") +
            " ORDER BY 1 DESC",
          ...(where?.includes("?") ? [user.doctor!] : []),
        );
      }),
    );
    return json({
      user,
      ...Object.fromEntries(tables.map((t, i) => [t, result[i].results])),
    });
  }
  ensure(
    admin ||
      (!clinician &&
        ["patient", "booking", "status", "admit", "charge", "payment"].includes(
          op!,
        )) ||
      (clinician && op === "consult"),
    "This role cannot perform that action.",
    403,
  );
  async function save(
    statement: D1PreparedStatement,
    message = "This record has changed. Refresh and try again.",
  ) {
    const r = await statement.run();
    ensure(r.meta.changes === 1, message);
    return json({ id: r.meta.last_row_id }, 201);
  }
  switch (op) {
    case "patient": {
      const x = z
        .object({
          id: id.optional(),
          name: str.min(2),
          age: z.number().int().min(0).max(120),
          gender: z.enum(["Female", "Male", "Other"]),
          address: str,
          phone,
          emergency: str.min(5),
        })
        .parse(input);
      const args = [x.name, x.age, x.gender, x.phone, x.address, x.emergency];
      return save(
        x.id
          ? q(
              "UPDATE patients SET name=?,age=?,gender=?,phone=?,address=?,emergency=? WHERE id=?",
              ...args,
              x.id,
            )
          : q(
              "INSERT INTO patients VALUES(NULL,?,?,?,?,?,?,?)",
              ...args,
              now(),
            ),
      );
    }
    case "doctor": {
      const x = z
        .object({
          id: id.optional(),
          name: str,
          department: str,
          speciality: str,
          start: clock,
          end: clock,
        })
        .parse(input);
      ensure(x.start < x.end, "Availability must end after it starts.", 422);
      const args = [x.name, x.department, x.speciality, x.start, x.end];
      return save(
        x.id
          ? q(
              "UPDATE doctors SET name=?,department=?,speciality=?,start=?,end=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM visits WHERE doctor=? AND status NOT IN ('Completed','Cancelled') AND at>=? AND (substr(at,12)<? OR substr(at,12)>=?))",
              ...args,
              x.id,
              x.id,
              day(),
              x.start,
              x.end,
            )
          : q("INSERT INTO doctors VALUES(NULL,?,?,?,?,?)", ...args),
        "Check existing appointments before changing availability.",
      );
    }
    case "booking": {
      const x = z
        .object({ patient: id, doctor: id, at: datetime, reason: str })
        .parse(input);
      ensure(
        x.at >= day() && slots.includes(x.at.slice(-5)),
        "Choose a slot today or later.",
        422,
      );
      return save(
        q(
          "INSERT INTO visits SELECT NULL,?,id,department,?,?,'Booked' FROM doctors WHERE id=? AND start<=? AND end>?",
          x.patient,
          x.at,
          x.reason,
          x.doctor,
          x.at.slice(-5),
          x.at.slice(-5),
        ),
        "Doctor unavailable at this time.",
      );
    }
    case "status": {
      const x = z
        .object({
          id,
          status: z.enum(["Confirmed", "Checked-in", "Cancelled"]),
        })
        .parse(input);
      return save(
        q(
          "UPDATE visits SET status=? WHERE id=? AND status IN ('Booked','Confirmed','Checked-in') AND (status='Booked' OR ?='Cancelled' OR (status='Confirmed' AND ?='Checked-in'))",
          x.status,
          x.id,
          x.status,
          x.status,
        ),
      );
    }
    case "consult": {
      const x = z
        .object({
          visit: id,
          diagnosis: note,
          notes: note,
          symptoms: note,
          advice: note,
          prescription: z.array(str).max(20),
        })
        .parse(input);
      const r = await db.batch([
        q(
          "INSERT INTO consults SELECT id,?,?,?,?,? FROM visits WHERE id=? AND status NOT IN ('Cancelled','Completed') AND (doctor=? OR ?=1)",
          x.diagnosis,
          x.notes,
          x.symptoms,
          x.advice,
          JSON.stringify(x.prescription),
          x.visit,
          user.doctor || 0,
          +admin,
        ),
        q(
          "UPDATE visits SET status='Completed' WHERE id=? AND EXISTS(SELECT 1 FROM consults WHERE visit=visits.id) AND status NOT IN ('Cancelled','Completed')",
          x.visit,
        ),
      ]);
      ensure(r[0].meta.changes, "Visit closed or assigned to another doctor.");
      return json({ ok: true });
    }
    case "bed": {
      const x = z
        .object({
          id: id.optional(),
          ward: str,
          room: str,
          number: str,
          state: z.enum(states),
        })
        .parse(input);
      const args = [x.ward, x.room, x.number, x.state];
      return save(
        x.id
          ? q(
              "UPDATE beds SET ward=?,room=?,number=?,state=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM admissions WHERE bed=? AND status='Admitted')",
              ...args,
              x.id,
              x.id,
            )
          : q("INSERT INTO beds VALUES(NULL,?,?,?,?)", ...args),
        "An occupied bed cannot be changed.",
      );
    }
    case "admit": {
      const x = z
        .object({
          patient: id,
          doctor: id,
          bed: id,
          at: datetime,
          reason: note,
        })
        .parse(input);
      ensure(x.at <= now(), "Admission cannot be in the future.", 422);
      return save(
        q(
          "INSERT INTO admissions SELECT NULL,?,id,department,?,?,?,'Admitted' FROM doctors WHERE id=? AND EXISTS(SELECT 1 FROM beds WHERE id=? AND state='Available')",
          x.patient,
          x.bed,
          x.at,
          x.reason,
          x.doctor,
          x.bed,
        ),
        "Bed unavailable or clinician missing.",
      );
    }
    case "charge": {
      const x = z
        .object({
          bill: id,
          category: str.refine((k) => Object.hasOwn(prices, k)),
          label: str,
          rate: amount,
          qty: id.max(999),
        })
        .parse(input);
      return save(
        q(
          "INSERT INTO charges SELECT NULL,id,?,?,?,? FROM admissions WHERE id=? AND status='Admitted'",
          x.category,
          x.label,
          x.rate,
          x.qty,
          x.bill,
        ),
        "Bill already closed.",
      );
    }
    case "payment": {
      const x = z
        .object({
          bill: id,
          amount,
          mode: z.enum(modes),
          reference: z.string().trim().max(120),
        })
        .parse(input);
      return save(
        q(
          "INSERT INTO payments SELECT NULL,id,?,?,?,? FROM admissions WHERE id=? AND status='Admitted' AND " +
            balance +
            ">=?",
          x.amount,
          x.mode,
          x.reference,
          now(),
          x.bill,
          x.amount,
        ),
        "Payment exceeds the balance or bill is closed.",
      );
    }
    case "discharge": {
      const x = z
        .object({
          bill: id,
          at: datetime,
          diagnosis: note,
          summary: note,
          advice: note,
          followup: note,
        })
        .parse(input);
      ensure(x.at <= now(), "Discharge cannot be in the future.", 422);
      const r = await db.batch([
        q(
          "INSERT INTO discharges SELECT id,?,?,?,?,? FROM admissions WHERE id=? AND status='Admitted' AND at<=? AND EXISTS(SELECT 1 FROM charges WHERE bill=admissions.id) AND " +
            balance +
            "=0",
          x.at,
          x.diagnosis,
          x.summary,
          x.advice,
          x.followup,
          x.bill,
          x.at,
        ),
        q(
          "UPDATE admissions SET status='Discharged' WHERE id=? AND status='Admitted' AND EXISTS(SELECT 1 FROM discharges WHERE bill=admissions.id)",
          x.bill,
        ),
      ]);
      ensure(
        r[0].meta.changes,
        "Check stay dates and settle the itemised bill before discharge.",
      );
      return json({ ok: true });
    }
    default:
      return json({ error: "Unknown action" }, 404);
  }
}
// Evaluated inside the same write as the payment or discharge.
const balance =
  "(SELECT coalesce(sum(rate*qty),0) FROM charges WHERE bill=admissions.id)-(SELECT coalesce(sum(amount),0) FROM payments WHERE bill=admissions.id)";
export async function GET(req: Request) {
  try {
    return await handle(req);
  } catch (err) {
    if (err instanceof Problem) return json({ error: err.message }, err.status);
    if (err instanceof z.ZodError) {
      const i = err.issues[0];
      return json({ error: i.path.join(" ") + ": " + i.message }, 422);
    }
    if (/constraint/i.test(String(err)))
      return json(
        {
          error:
            "Conflict. Check the appointment slot, patient, bed or unique record number.",
        },
        409,
      );
    return json(
      { error: "Unable to process the request. Please try again." },
      500,
    );
  }
}
export const POST = GET;
