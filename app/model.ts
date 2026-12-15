export type Doctor = {
  id: number;
  name: string;
  department: string;
  speciality: string;
  start: string;
  end: string;
};
export type Patient = {
  id: number;
  name: string;
  age: number;
  gender: string;
  phone: string;
  address: string;
  emergency: string;
  created: string;
};
export type Visit = {
  id: number;
  patient: number;
  doctor: number;
  department: string;
  at: string;
  reason: string;
  status: string;
};
export type Consult = {
  visit: number;
  diagnosis: string;
  notes: string;
  symptoms: string;
  advice: string;
  prescription: string;
};
export type Bed = {
  id: number;
  ward: string;
  room: string;
  number: string;
  state: string;
};
export type Stay = Visit & { bed: number };
export type Line = {
  id: number;
  bill: number;
  label: string;
  category: string;
  rate: number;
  qty: number;
};
export type Payment = {
  id: number;
  bill: number;
  amount: number;
  mode: string;
  reference: string;
  at: string;
};
export type Discharge = {
  bill: number;
  at: string;
  diagnosis: string;
  summary: string;
  advice: string;
  followup: string;
};
export type Staff = {
  name: string;
  role: "Admin" | "Reception" | "Doctor";
  doctor: number | null;
  email: string;
};
export type Data = {
  user: Staff;
  patients: Patient[];
  doctors: Doctor[];
  visits: Visit[];
  consults: Consult[];
  beds: Bed[];
  admissions: Stay[];
  charges: Line[];
  payments: Payment[];
  discharges: Discharge[];
};

export const now = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 16);
export const day = (offset = 0) =>
  new Date(Date.now() + 19800000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
export const uhid = (n: number) => "MH-" + String(n + 10000);
export const money = (n: number) =>
  "₹" +
  (n / 100).toLocaleString("en-IN", { minimumFractionDigits: n % 100 ? 2 : 0 });
export const date = (s: string) =>
  new Date(s.slice(0, 10) + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const time = (s: string) =>
  new Date("2000-01-01T" + s.slice(-5)).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
export const prices = {
  "Room / bed": 1800,
  Consultation: 600,
  Procedure: 2500,
  Lab: 450,
  Pharmacy: 250,
  Other: 100,
};
export const modes = ["UPI", "Cash", "Card", "Bank transfer"] as const;
export const statuses = [
  "Booked",
  "Confirmed",
  "Checked-in",
  "Completed",
  "Cancelled",
];
export const states = ["Available", "Cleaning", "Maintenance"] as const;
export const slots = Array.from(
  { length: 48 },
  (_, i) =>
    String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
);
export function invoice(d: Data, id: number) {
  const items = d.charges.filter((x) => x.bill === id),
    payments = d.payments.filter((x) => x.bill === id);
  const total = items.reduce((a, x) => a + x.qty * x.rate, 0),
    paid = payments.reduce((a, x) => a + x.amount, 0);
  return {
    items,
    payments,
    total,
    paid,
    due: total - paid,
    status: !paid ? "Unpaid" : paid < total ? "Partially Paid" : "Paid",
  };
}
