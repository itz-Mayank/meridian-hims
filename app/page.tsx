"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Stethoscope,
  BedDouble,
  ClipboardPlus,
  ReceiptText,
  LogOut,
  Search,
  Menu,
  X,
  Plus,
  CalendarPlus,
  UserPlus,
  Building2,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  FileText,
  Printer,
  CalendarCheck,
} from "lucide-react";
import { Brand, Login } from "./brand";
import { Overview } from "./overview";
import {
  day,
  now,
  time,
  date,
  uhid,
  invoice,
  money,
  modes,
  states,
  statuses,
  prices,
  slots,
  type Data,
  type Visit,
  type Patient,
} from "./model";

const icons = {
  Dashboard: LayoutDashboard,
  Patients: Users,
  Appointments: CalendarDays,
  Doctors: Stethoscope,
  Admissions: ClipboardPlus,
  Beds: BedDouble,
  Billing: ReceiptText,
  Discharges: FileText,
};
type Modal = { kind: string; id?: number; patient?: number; doctor?: number };
const badge = (s: string) => (
  <span className={"badge " + s.replaceAll(" ", "")}>{s}</span>
);
const initials = (s: string) =>
  s
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
const options = (a: readonly string[]) =>
  a.map((x) => <option key={x}>{x}</option>);
const matches = (query: string, ...xs: unknown[]) =>
  xs.join(" ").toLowerCase().includes(query.trim().toLowerCase());
const field = (
  label: string,
  name: string,
  value: string | number = "",
  type = "text",
  attrs: React.InputHTMLAttributes<HTMLInputElement> = {},
) => (
  <label>
    {label}
    <input
      name={name}
      defaultValue={value}
      required
      maxLength={250}
      type={type}
      {...attrs}
    />
  </label>
);
function Table({ cols, rows }: { cols: string[]; rows: ReactNode[][] }) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((x, j) => (
                <td key={j} data-label={cols[j]}>
                  {x}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty">
      <CalendarCheck />
      No matching records
    </div>
  );
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="bar">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
async function request<T = { id: number }>(action: string, body?: object) {
  const res = await fetch(
    "/api/" + action,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok)
    throw Object.assign(new Error(data.error || "Please try again."), {
      status: res.status,
    });
  return data;
}
export default function App() {
  const [data, setData] = useState<Data | null>(),
    [error, err] = useState(""),
    [busy, setBusy] = useState(false),
    [toast, say] = useState("");
  const [page, setPage] = useState("Dashboard"),
    [query, search] = useState(""),
    [filter, setFilter] = useState(""),
    [when, setWhen] = useState("");
  const [mobile, toggle] = useState(false),
    [modal, setModal] = useState<Modal>(),
    [global, lookup] = useState(""),
    [doc, setDoc] = useState(0),
    [bookingDate, setDate] = useState(""),
    [category, setCategory] = useState("Room / bed");
  function show(kind = "", id?: number, patient?: number, doctor?: number) {
    err("");
    lookup("");
    setDoc(doctor || 0);
    setDate(day());
    setCategory("Room / bed");
    setModal(kind ? { kind, id, patient, doctor } : undefined);
  }
  function go(p: string) {
    show();
    setPage(p);
    search("");
    setFilter("");
    setWhen(p === "Appointments" ? day() : "");
    toggle(false);
    window.scrollTo(0, 0);
  }
  async function run(
    action = "records",
    body?: object,
    message = "",
    after?: (id: number) => void,
  ) {
    if (busy) return;
    setBusy(true);
    err("");
    try {
      const result = body ? await request(action, body) : null;
      if (action === "logout") {
        setData(null);
        go("Dashboard");
        return;
      }
      setData(await request<Data>("records"));
      if (message) say(message);
      if (result) {
        show();
        after?.(result.id);
      }
    } catch (e) {
      const ex = e as Error & { status: number };
      if (ex.status === 401 || !data) {
        setData(null);
        setModal(undefined);
      }
      if (!(action === "records" && ex.status === 401)) err(ex.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void run();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => say(""), 3600);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById("lookup")?.focus();
      }
      if (e.key === "Escape") {
        lookup("");
        toggle(false);
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  if (data === undefined)
    return <div className="empty">Loading workspace…</div>;
  if (!data)
    return <Login busy={busy} error={error} submit={(x) => run("login", x)} />;
  const d = data,
    admin = d.user.role === "Admin",
    clinical = d.user.role === "Doctor",
    canConsult = admin || clinical;
  const patient = (id: number) => d.patients.find((p) => p.id === id)!;
  const doctor = (id: number) => d.doctors.find((p) => p.id === id)!;
  const bed = (id: number) => d.beds.find((b) => b.id === id)!;
  const active = d.admissions.filter((a) => a.status === "Admitted");
  const state = (id: number) =>
    active.some((a) => a.bed === id) ? "Occupied" : bed(id).state;
  const find = (p: Patient, q: string) =>
    matches(q, p.name, p.phone, uhid(p.id));
  const person = (p: Patient) => (
    <button className="person" onClick={() => show("Patient profile", p.id)}>
      <span className={"avatar c" + (p.id % 5)}>{initials(p.name)}</span>
      <span>
        {p.name}
        <small>{uhid(p.id)}</small>
      </span>
    </button>
  );
  const clinician = (id: number) => (
    <span>
      Dr. {doctor(id).name}
      <small>{doctor(id).department}</small>
    </span>
  );
  const view = (kind: string, id: number, label = "View") => (
    <button className="link" onClick={() => show(kind, id)}>
      {label}
    </button>
  );
  const home = page === "Dashboard",
    appointments = page === "Appointments";
  const actions: Record<string, ReactNode> = {
    Dashboard: (
      <>
        <button onClick={() => show("Book appointment")}>
          <CalendarPlus />
          Book appointment
        </button>
        <button className="primary" onClick={() => show("Register patient")}>
          <UserPlus />
          Register patient
        </button>
      </>
    ),
    Patients: (
      <button className="primary" onClick={() => show("Register patient")}>
        <UserPlus />
        Register patient
      </button>
    ),
    Appointments: (
      <button className="primary" onClick={() => show("Book appointment")}>
        <CalendarPlus />
        Book appointment
      </button>
    ),
    Admissions: (
      <button className="primary" onClick={() => show("Admit patient")}>
        <ClipboardPlus />
        Admit patient
      </button>
    ),
    Beds: admin && (
      <button className="primary" onClick={() => show("Add bed")}>
        <Plus />
        Add bed
      </button>
    ),
    Doctors: admin && (
      <button className="primary" onClick={() => show("Add doctor")}>
        <Plus />
        Add doctor
      </button>
    ),
  };
  const filters: Record<string, readonly string[]> = {
    Appointments: statuses,
    Beds: [...states, "Occupied"],
    Admissions: ["Admitted", "Discharged"],
    Billing: ["Unpaid", "Partially Paid", "Paid"],
    Doctors: [...new Set(d.doctors.map((x) => x.department))],
  };
  const visits = d.visits
    .filter((v) =>
      home
        ? v.at.startsWith(day())
        : (!when || v.at.startsWith(when)) &&
          (!filter || v.status === filter) &&
          (find(patient(v.patient), query) ||
            matches(query, doctor(v.doctor).name, v.department, v.reason)),
    )
    .sort((a, b) => a.at.localeCompare(b.at));
  function visitRows(list: Visit[]) {
    return list.map((v) => [
      person(patient(v.patient)),
      clinician(v.doctor),
      <span key="time">
        {time(v.at)}
        {!home && <small>{date(v.at)}</small>}
      </span>,
      v.reason,
      badge(v.status),
      view("Appointment", v.id, "Open"),
    ]);
  }
  function records() {
    if (home || appointments)
      return (
        <Table
          cols={["Patient", "Doctor", "Time", "Reason", "Status", "Action"]}
          rows={visitRows(home ? visits.slice(0, 6) : visits)}
        />
      );
    if (page === "Patients")
      return (
        <Table
          cols={["Patient", "Age", "Gender", "Phone", "Registered", "Action"]}
          rows={d.patients
            .filter((p) => find(p, query))
            .map((p) => [
              person(p),
              p.age,
              p.gender,
              p.phone,
              date(p.created),
              view("Patient profile", p.id, "View profile"),
            ])}
        />
      );
    if (page === "Doctors")
      return (
        <Table
          cols={["Doctor", "Speciality", "Daily hours", "Today", "Action"]}
          rows={d.doctors
            .filter(
              (x) =>
                (!filter || x.department === filter) &&
                matches(query, x.name, x.speciality, x.department),
            )
            .map((x) => [
              clinician(x.id),
              x.speciality,
              time(x.start) + " – " + time(x.end),
              d.visits.filter(
                (v) =>
                  v.doctor === x.id &&
                  v.at.startsWith(day()) &&
                  v.status !== "Cancelled",
              ).length + " visits",
              admin ? (
                view("Edit doctor", x.id, "Edit")
              ) : !clinical ? (
                <button
                  className="link"
                  onClick={() =>
                    show("Book appointment", undefined, undefined, x.id)
                  }
                >
                  Book
                </button>
              ) : (
                "—"
              ),
            ])}
        />
      );
    if (page === "Beds")
      return (
        <div className="beds">
          {d.beds
            .slice()
            .reverse()
            .filter(
              (b) =>
                (!filter || state(b.id) === filter) &&
                matches(query, b.number, b.room, b.ward),
            )
            .map((b) => {
              const a = active.find((x) => x.bed === b.id);
              return (
                <div className="bed" key={b.id}>
                  <div className="bar">
                    <BedDouble />
                    {badge(state(b.id))}
                  </div>
                  <h3>{b.number}</h3>
                  <small>
                    {b.ward} · Room {b.room}
                  </small>
                  {a
                    ? view("Admission", a.id, patient(a.patient).name)
                    : admin
                      ? view("Edit bed", b.id, "Manage bed")
                      : null}
                </div>
              );
            })}
        </div>
      );
    const stays = d.admissions.filter(
      (a) =>
        find(patient(a.patient), query) ||
        matches(query, doctor(a.doctor).name, bed(a.bed).number, "INV-" + a.id),
    );
    if (page === "Billing")
      return (
        <Table
          cols={["Patient", "Invoice", "Total", "Balance", "Status", "Action"]}
          rows={stays
            .filter((a) => !filter || invoice(d, a.id).status === filter)
            .map((a) => {
              const b = invoice(d, a.id);
              return [
                person(patient(a.patient)),
                "INV-" + a.id,
                money(b.total),
                money(b.due),
                badge(b.status),
                view("Bill", a.id, "View bill"),
              ];
            })}
        />
      );
    if (page === "Discharges")
      return (
        <Table
          cols={["Patient", "Discharged", "Doctor", "Diagnosis", "Action"]}
          rows={stays
            .filter((a) => a.status === "Discharged")
            .map((a) => {
              const x = d.discharges.find((y) => y.bill === a.id)!;
              return [
                person(patient(a.patient)),
                date(x.at) + " · " + time(x.at),
                clinician(a.doctor),
                x.diagnosis,
                view("Admission", a.id, "Summary"),
              ];
            })}
        />
      );
    return (
      <Table
        cols={[
          "Patient",
          "Attending doctor",
          "Bed",
          "Admitted",
          "Status",
          "Action",
        ]}
        rows={stays
          .filter((a) => !filter || a.status === filter)
          .map((a) => [
            person(patient(a.patient)),
            clinician(a.doctor),
            bed(a.bed).number,
            date(a.at),
            badge(a.status),
            view("Admission", a.id, "Open"),
          ])}
      />
    );
  }

  function contents(m: Modal) {
    const { kind: k, id, patient: pid } = m;
    function form(
      action: string,
      submit: string,
      fields: ReactNode,
      extra: object = {},
      after?: (id: number) => void,
      confirm = false,
    ) {
      function save(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const obj: Record<string, unknown> = Object.fromEntries(
          new FormData(e.currentTarget),
        );
        for (const key of ["age", "doctor", "patient", "bed", "qty"])
          if (key in obj) obj[key] = Number(obj[key]);
        for (const key of ["rate", "amount"])
          if (key in obj) obj[key] = Math.round(Number(obj[key]) * 100);
        if (action === "booking") {
          obj.at = bookingDate + "T" + obj.slot;
          delete obj.slot;
        }
        if (action === "consult")
          obj.prescription = String(obj.prescription)
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean);
        if (confirm && !window.confirm(submit + "? This action is final."))
          return;
        void run(
          action,
          { ...obj, ...extra },
          submit === "Complete discharge"
            ? "Discharged · Bed released"
            : "Saved successfully",
          after,
        );
      }
      return (
        <form onSubmit={save}>
          <div className="fields">{fields}</div>
          <footer>
            <button type="button" onClick={() => show()}>
              Cancel
            </button>
            <button disabled={busy} className="primary">
              {busy ? "Saving…" : submit}
            </button>
          </footer>
        </form>
      );
    }
    const detail = (label: string, val: ReactNode) => (
      <div className="detail">
        <small>{label}</small>
        {val}
      </div>
    );
    const area = (label: string, key: string, required = true) => (
      <label className="wide">
        {label}
        <textarea name={key} maxLength={2000} required={required} />
      </label>
    );
    if (k === "Patient profile") {
      const p = patient(id!),
        a = active.find((x) => x.patient === id);
      return (
        <>
          <div className="summary">
            {person(p)}
            {!clinical && view("Edit patient", id!, "Edit details")}
          </div>
          <div className="fields">
            {detail("Age & gender", p.age + " years · " + p.gender)}
            {detail("Phone", p.phone)}
            {detail("Address", p.address)}
            {detail("Emergency contact", p.emergency)}
          </div>
          {!clinical && (
            <div className="actions">
              <button
                className="primary"
                onClick={() => show("Book appointment", undefined, id)}
              >
                <CalendarPlus />
                Book appointment
              </button>
              {a ? (
                view("Admission", a.id, "Current admission")
              ) : (
                <button onClick={() => show("Admit patient", undefined, id)}>
                  Admit patient
                </button>
              )}
            </div>
          )}
          <h3>Appointments & consultations</h3>
          {d.visits
            .filter((v) => v.patient === id)
            .map((v) => (
              <div className="row" key={v.id}>
                <span>
                  {v.department}
                  <small>
                    {date(v.at)} · {time(v.at)}
                  </small>
                </span>
                {badge(v.status)}
                {view("Appointment", v.id, "Open")}
              </div>
            ))}
          {!d.visits.some((v) => v.patient === id) && <p>No visits yet.</p>}
          <h3>Admissions, bills & discharges</h3>
          {d.admissions
            .filter((x) => x.patient === id)
            .map((x) => (
              <div key={x.id} className="row">
                <span>
                  {bed(x.bed).number} · {date(x.at)}
                  <small>{x.status}</small>
                </span>
                {!clinical &&
                  view("Bill", x.id, money(invoice(d, x.id).total) + " bill")}
                {view("Admission", x.id, "Details")}
              </div>
            ))}
          {!d.admissions.some((a) => a.patient === id) && (
            <p>No admissions yet.</p>
          )}
        </>
      );
    }
    if (k === "Register patient" || k === "Edit patient") {
      const p = id ? patient(id) : undefined;
      return form(
        "patient",
        p ? "Save changes" : "Register patient",
        <>
          {field("Full name", "name", p?.name, "text", { minLength: 2 })}
          {field("Age in years", "age", p?.age, "number", { min: 0, max: 120 })}
          <label>
            Gender
            <select name="gender" required defaultValue={p?.gender || ""}>
              <option value="">Select gender</option>
              {options(["Female", "Male", "Other"])}
            </select>
          </label>
          {field("Phone", "phone", p?.phone, "tel", {
            minLength: 8,
            maxLength: 19,
          })}
          {field("Address", "address", p?.address)}
          {field("Emergency contact", "emergency", p?.emergency, "text", {
            placeholder: "Name and phone",
            minLength: 5,
          })}
        </>,
        { id },
        (n) => show("Patient profile", id || n),
      );
    }
    if (k === "Add doctor" || k === "Edit doctor") {
      const x = id ? doctor(id) : undefined;
      return form(
        "doctor",
        "Save doctor",
        <>
          {field("Full name (without Dr.)", "name", x?.name)}
          {field("Department", "department", x?.department)}
          {field("Speciality", "speciality", x?.speciality)}
          <div />
          {["start", "end"].map((s, i) => (
            <label key={s}>
              {i ? "Available until" : "Available from"}
              <select
                name={s}
                defaultValue={i ? x?.end || "18:00" : x?.start || "09:00"}
              >
                {options(slots)}
              </select>
            </label>
          ))}
        </>,
        { id },
      );
    }
    if (k === "Add bed" || k === "Edit bed") {
      const b = id ? bed(id) : undefined;
      return form(
        "bed",
        "Save bed",
        <>
          {field("Ward", "ward", b?.ward)}
          {field("Room", "room", b?.room)}
          {field("Bed number", "number", b?.number)}
          <label>
            Status
            <select name="state" defaultValue={b?.state}>
              {options(states)}
            </select>
          </label>
        </>,
        { id },
      );
    }
    if (k === "Book appointment" || k === "Admit patient") {
      const booking = k === "Book appointment",
        x = doctor(doc);
      const selected = d.beds.filter((b) => state(b.id) === "Available");
      return form(
        booking ? "booking" : "admit",
        k,
        <>
          <label className="wide">
            Patient
            <select required name="patient" defaultValue={pid || ""}>
              <option value="">Select patient</option>
              {d.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {uhid(p.id)}
                </option>
              ))}
            </select>
          </label>
          <label className="wide">
            Doctor & department
            <select
              required
              name="doctor"
              value={doc || ""}
              onChange={(e) => setDoc(+e.target.value)}
            >
              <option value="">Select doctor</option>
              {d.doctors.map((x) => (
                <option key={x.id} value={x.id}>
                  Dr. {x.name} · {x.department}
                </option>
              ))}
            </select>
          </label>
          {booking ? (
            <>
              <label>
                Appointment date
                <input
                  type="date"
                  min={day()}
                  value={bookingDate}
                  required
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                Time slot (IST)
                <select
                  key={doc + bookingDate}
                  name="slot"
                  defaultValue=""
                  required
                  disabled={!doc}
                >
                  <option value="">
                    {doc ? "Select slot" : "Choose doctor first"}
                  </option>
                  {x &&
                    slots
                      .filter((t) => t >= x.start && t < x.end)
                      .map((t) => {
                        const taken = d.visits.some(
                          (v) =>
                            v.doctor === doc &&
                            v.status !== "Cancelled" &&
                            v.at === bookingDate + "T" + t,
                        );
                        return (
                          <option value={t} key={t} disabled={taken}>
                            {time(t)}
                            {taken ? " · Booked" : ""}
                          </option>
                        );
                      })}
                </select>
              </label>
            </>
          ) : (
            <>
              {field("Admitted at (IST)", "at", now(), "datetime-local", {
                max: now(),
              })}
              <label>
                Available bed
                <select name="bed" defaultValue="" required>
                  <option value="">
                    {selected.length ? "Select bed" : "No beds available"}
                  </option>
                  {selected.reverse().map((b) => (
                    <option value={b.id} key={b.id}>
                      {b.number} · {b.ward} · {b.room}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {area(
            booking ? "Reason for visit" : "Reason for admission",
            "reason",
          )}
        </>,
        {},
        (n) => show(booking ? "Appointment" : "Admission", n),
      );
    }
    if (k === "Appointment") {
      const v = d.visits.find((x) => x.id === id)!,
        c = d.consults.find((x) => x.visit === id);
      const open = !["Completed", "Cancelled"].includes(v.status);
      return (
        <>
          <div className="summary">
            {person(patient(v.patient))}
            {badge(v.status)}
          </div>
          <div className="fields">
            {detail("Assigned doctor", clinician(v.doctor))}
            {detail("Appointment", date(v.at) + " · " + time(v.at))}
            {detail("Reason", v.reason)}
          </div>
          {open && !clinical && (
            <div className="actions">
              {v.status !== "Checked-in" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    run(
                      "status",
                      {
                        id,
                        status:
                          v.status === "Booked" ? "Confirmed" : "Checked-in",
                      },
                      "Visit updated",
                      () => show(k, id),
                    )
                  }
                >
                  {v.status === "Booked" ? "Confirm booking" : "Check in"}
                </button>
              )}
              <button
                className="danger"
                disabled={busy}
                onClick={() =>
                  window.confirm("Cancel this appointment?") &&
                  run(
                    "status",
                    { id, status: "Cancelled" },
                    "Booking cancelled",
                  )
                }
              >
                Cancel booking
              </button>
            </div>
          )}
          {open && canConsult && (
            <>
              <h3>Consultation</h3>
              {form(
                "consult",
                "Complete visit",
                <>
                  {field("Symptoms", "symptoms")}
                  {field("Diagnosis", "diagnosis")}
                  {area("Visit notes", "notes")}
                  {area("Advice", "advice")}
                  {area(
                    "Prescription items · one per line (optional)",
                    "prescription",
                    false,
                  )}
                </>,
                { visit: v.id },
                () => show(k, id),
                true,
              )}
            </>
          )}
          {c && (
            <>
              <h3>Consultation</h3>
              {detail("Symptoms", c.symptoms)}
              {detail("Diagnosis", c.diagnosis)}
              {detail("Notes", c.notes)}
              {detail("Advice", c.advice)}
              {detail(
                "Prescription",
                JSON.parse(c.prescription).join("\n") || "None",
              )}
            </>
          )}
          {v.status === "Completed" && !clinical && (
            <footer>
              <button
                className="primary"
                onClick={() =>
                  show("Admit patient", undefined, v.patient, v.doctor)
                }
              >
                Admit patient
              </button>
            </footer>
          )}
        </>
      );
    }
    const a = d.admissions.find((x) => x.id === id)!,
      b = invoice(d, id!),
      z = d.discharges.find((x) => x.bill === id);
    const closed = a.status === "Discharged";
    const bill = (
      <>
        <div className="row">
          <h3>Invoice INV-{id}</h3>
          {badge(b.status)}
        </div>
        {b.items.map((i) => (
          <div className="row" key={i.id}>
            <span>
              {i.label}
              <small>
                {i.category} · {i.qty} × {money(i.rate)}
              </small>
            </span>
            <b>{money(i.qty * i.rate)}</b>
          </div>
        ))}
        {!b.items.length && <p>Add at least one charge before discharge.</p>}
        <div className="summary totals">
          {detail("Subtotal / total", money(b.total))}
          {detail("Paid", money(b.paid))}
          {detail("Balance", money(b.due))}
        </div>
        {b.payments.map((p) => (
          <div className="row" key={p.id}>
            <span>
              {p.mode} · {date(p.at)} {time(p.at)}
              <small>{p.reference}</small>
            </span>
            {money(p.amount)}
          </div>
        ))}
      </>
    );
    const head = (
      <div className="summary">
        {person(patient(a.patient))}
        {badge(a.status)}
      </div>
    );
    const discharge = admin && !closed && (
      <button onClick={() => show("Discharge", id)}>Discharge</button>
    );
    if (k === "Admission")
      return (
        <>
          {head}
          <div className="fields">
            {detail("Attending doctor", clinician(a.doctor))}
            {detail("Admitted", date(a.at) + " · " + time(a.at))}
            {detail("Bed", bed(a.bed).ward + " · " + bed(a.bed).number)}
            {detail("Reason", a.reason)}
          </div>
          {z && (
            <>
              <h3>
                Discharge · {date(z.at)} {time(z.at)}
              </h3>
              {detail("Diagnosis", z.diagnosis)}
              {detail("Summary", z.summary)}
              {detail("Advice", z.advice)}
              {detail("Follow-up", z.followup)}
            </>
          )}
          <footer>
            {discharge}
            {!clinical && (
              <button className="primary" onClick={() => show("Bill", id)}>
                View bill
              </button>
            )}
          </footer>
        </>
      );
    if (k === "Bill")
      return (
        <>
          {head}
          {bill}
          <div className="actions">
            <button onClick={() => window.print()}>
              <Printer />
              Print
            </button>
            {!closed && (
              <>
                <button onClick={() => show("Add charge", id)}>
                  <Plus />
                  Add charge
                </button>
                <button
                  className="primary"
                  disabled={!b.due}
                  onClick={() => show("Record payment", id)}
                >
                  Record payment
                </button>
                {discharge}
              </>
            )}
          </div>
        </>
      );
    if (k === "Add charge")
      return form(
        "charge",
        "Add charge",
        <>
          <label>
            Category
            <select
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {options(Object.keys(prices))}
            </select>
          </label>
          <label>
            Description
            <input
              key={category}
              name="label"
              defaultValue={category}
              required
            />
          </label>
          <label>
            Unit price (₹)
            <input
              key={category}
              name="rate"
              type="number"
              defaultValue={prices[category as keyof typeof prices]}
              min=".01"
              step=".01"
              required
            />
          </label>
          {field("Quantity", "qty", 1, "number", { min: 1, max: 999 })}
        </>,
        { bill: id },
        () => show("Bill", id),
      );
    if (k === "Record payment")
      return (
        <>
          {head}
          <h3>Outstanding {money(b.due)}</h3>
          {form(
            "payment",
            "Record payment",
            <>
              {field("Amount (₹)", "amount", b.due / 100, "number", {
                min: 0.01,
                max: b.due / 100,
                step: 0.01,
              })}
              <label>
                Mode<select name="mode">{options(modes)}</select>
              </label>
              {field("Reference (optional)", "reference", "", "text", {
                required: false,
                maxLength: 120,
              })}
            </>,
            { bill: id },
            () => show("Bill", id),
            true,
          )}
        </>
      );
    return (
      <>
        {head}
        {bill}
        {b.due || !b.total ? (
          <>
            <div role="alert">
              Discharge blocked.{" "}
              {b.due
                ? "Settle the outstanding balance first."
                : "Add charges and settle the bill first."}
            </div>
            <footer>{view("Bill", a.id, "Return to bill")}</footer>
          </>
        ) : (
          form(
            "discharge",
            "Complete discharge",
            <>
              {field("Discharge time (IST)", "at", now(), "datetime-local", {
                min: a.at,
                max: now(),
              })}
              {field("Diagnosis", "diagnosis")}
              {area("Discharge summary", "summary")}
              {area("Advice", "advice")}
              {area("Follow-up", "followup")}
            </>,
            { bill: a.id },
            () => show("Admission", id),
            true,
          )
        )}
      </>
    );
  }

  const quick = d.patients.filter((p) => find(p, global)).slice(0, 6);
  return (
    <div className="shell">
      {mobile && (
        <button
          className="veil"
          aria-label="Close menu"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={mobile ? "open" : ""}>
        <Brand />
        <nav>
          {Object.entries(icons).map(([p, Icon]) => {
            if (
              (clinical && ["Beds", "Billing"].includes(p)) ||
              (!canConsult && p === "Discharges")
            )
              return null;
            return (
              <div key={p}>
                {p === "Dashboard" && <small>Workspace</small>}
                {p === "Admissions" && <small>Inpatient care</small>}
                <button
                  className={page === p ? "current" : ""}
                  onClick={() => go(p)}
                >
                  <Icon />
                  {p}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="facility">
          <Building2 />
          <div>
            Meridian Hospital<small>Pune · Main campus</small>
          </div>
        </div>
        <button className="exit" onClick={() => run("logout", {})}>
          <LogOut />
          Sign out
        </button>
      </aside>
      <main>
        <header>
          <button
            className="icon burger"
            aria-label="Menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="quick">
            <div className="withIcon">
              <Search />
              <input
                id="lookup"
                aria-label="Find a patient"
                placeholder="Search patients by name, UHID or phone"
                value={global}
                onChange={(e) => lookup(e.target.value)}
              />
              {global ? (
                <button className="icon" onClick={() => lookup("")}>
                  <X />
                </button>
              ) : (
                <kbd>Ctrl K</kbd>
              )}
            </div>
            {global && (
              <div className="results">
                {quick.length ? (
                  quick.map((p) => <div key={p.id}>{person(p)}</div>)
                ) : (
                  <p>No patients found</p>
                )}
              </div>
            )}
          </div>
          <div className="today">
            <CalendarDays />
            {date(day())}
          </div>
          <button
            className={"icon " + (busy ? "spin" : "")}
            disabled={busy}
            onClick={() => run("records", undefined, "Records refreshed")}
            aria-label="Refresh records"
            title="Refresh records"
          >
            <RefreshCw />
          </button>
          <div className="staff">
            <span className="avatar">{initials(d.user.name)}</span>
            <div>
              {d.user.name}
              <small>{d.user.role}</small>
            </div>
          </div>
        </header>
        <div className="content">
          <div className="title">
            <div>
              <h1>{home && clinical ? "My dashboard" : page}</h1>
              <p>
                {home
                  ? "Welcome back, " +
                    d.user.name.split(" ")[0] +
                    ". Here’s your overview for today."
                  : clinical
                    ? "Your assigned patient records"
                    : "Meridian Hospital · " +
                      (appointments ? "Outpatient care" : page)}
              </p>
            </div>
            {!clinical && <div className="actions">{actions[page]}</div>}
          </div>
          {error && !modal && <div role="alert">{error}</div>}
          {home && !clinical && <Overview data={d} go={go} />}
          <section className="card listing">
            {home ? (
              <div className="bar">
                <h2>
                  Today’s appointments{" "}
                  <span className="count">{visits.length}</span>
                </h2>
                <button className="link" onClick={() => go("Appointments")}>
                  View all
                </button>
              </div>
            ) : (
              <div className="tools">
                <div className="withIcon">
                  <Search />
                  <input
                    type="search"
                    placeholder={"Search " + page.toLowerCase()}
                    aria-label={"Search " + page}
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
                {appointments && (
                  <>
                    <input
                      aria-label="Filter date"
                      type="date"
                      value={when}
                      onChange={(e) => setWhen(e.target.value)}
                    />
                    <button onClick={() => setWhen(when ? "" : day())}>
                      {when ? "All dates" : "Today"}
                    </button>
                  </>
                )}
                {filters[page] && (
                  <select
                    aria-label="Filter records"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="">
                      All {page === "Doctors" ? "departments" : "statuses"}
                    </option>
                    {options(filters[page])}
                  </select>
                )}
              </div>
            )}
            {records()}
          </section>
          <small className="notice">
            <ShieldCheck /> Demo workspace · Fictional data only · Times in IST
          </small>
        </div>
      </main>
      {modal && (
        <Dialog
          key={modal.kind + modal.id}
          title={modal.kind}
          close={() => show()}
        >
          <div className="body">
            {contents(modal)}
            {error && <div role="alert">{error}</div>}
            {toast && (
              <div role="status">
                <CheckCircle2 />
                {toast}
              </div>
            )}
          </div>
        </Dialog>
      )}
      {!modal && toast && (
        <div role="status" className="toast">
          <CheckCircle2 />
          {toast}
        </div>
      )}
    </div>
  );
}
