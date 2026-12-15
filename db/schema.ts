import {
  integer,
  text,
  sqliteTable,
  uniqueIndex,
  check,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () => integer().primaryKey({ autoIncrement: true });
const str = () => text().notNull();
const num = () => integer().notNull();
export const doctors = sqliteTable("doctors", {
  id: id(),
  name: str(),
  department: str(),
  speciality: str(),
  start: str(),
  end: str(),
});
export const users = sqliteTable("users", {
  id: id(),
  name: str(),
  email: str().unique(),
  role: str(),
  digest: str(),
  doctor: integer().references(() => doctors.id),
});
export const sessions = sqliteTable("sessions", {
  hash: text().primaryKey(),
  user: num().references(() => users.id),
  expires: num(),
});
export const patients = sqliteTable("patients", {
  id: id(),
  name: str(),
  age: num(),
  gender: str(),
  phone: str(),
  address: str(),
  emergency: str(),
  created: str(),
});
const patient = () => num().references(() => patients.id);
const doctor = () => num().references(() => doctors.id);
export const visits = sqliteTable(
  "visits",
  {
    id: id(),
    patient: patient(),
    doctor: doctor(),
    department: str(),
    at: str(),
    reason: str(),
    status: str(),
  },
  (t) => [
    uniqueIndex("doctor_slot")
      .on(t.doctor, t.at)
      .where(sql`status <> 'Cancelled'`),
    uniqueIndex("patient_slot")
      .on(t.patient, t.at)
      .where(sql`status <> 'Cancelled'`),
  ],
);
export const consults = sqliteTable("consults", {
  visit: integer()
    .primaryKey()
    .references(() => visits.id),
  diagnosis: str(),
  notes: str(),
  symptoms: str(),
  advice: str(),
  prescription: str(),
});
export const beds = sqliteTable("beds", {
  id: id(),
  ward: str(),
  room: str(),
  number: str().unique(),
  state: str(),
});
export const admissions = sqliteTable(
  "admissions",
  {
    id: id(),
    patient: patient(),
    doctor: doctor(),
    department: str(),
    bed: num().references(() => beds.id),
    at: str(),
    reason: str(),
    status: str(),
  },
  (t) => [
    uniqueIndex("bed_lock")
      .on(t.bed)
      .where(sql`status='Admitted'`),
    uniqueIndex("patient_lock")
      .on(t.patient)
      .where(sql`status='Admitted'`),
  ],
);
const bill = () => num().references(() => admissions.id);
export const charges = sqliteTable(
  "charges",
  {
    id: id(),
    bill: bill(),
    category: str(),
    label: str(),
    rate: num(),
    qty: num(),
  },
  (t) => [check("positive_line", sql`rate>0 AND qty>0`)],
);
export const payments = sqliteTable(
  "payments",
  {
    id: id(),
    bill: bill(),
    amount: num(),
    mode: str(),
    reference: str(),
    at: str(),
  },
  (t) => [check("positive_payment", sql`amount>0`)],
);
export const discharges = sqliteTable("discharges", {
  bill: integer()
    .primaryKey()
    .references(() => admissions.id),
  at: str(),
  diagnosis: str(),
  summary: str(),
  advice: str(),
  followup: str(),
});
