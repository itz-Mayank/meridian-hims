import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const base = process.env.TEST_URL || "http://127.0.0.1:8787";
const secrets = process.env.ADMIN_PASSWORD
  ? process.env
  : Object.fromEntries(
      readFileSync(".dev.vars", "utf8")
        .trim()
        .split(/\r?\n/)
        .map((x) => x.split("=")),
    );
const now = () => new Date(Date.now() + 19800000).toISOString().slice(0, 16);
function client() {
  let cookie = "";
  return async (op, body, expected) => {
    const res = await fetch(base + "/api/" + op, {
      method: body ? "POST" : "GET",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const next = res.headers.get("set-cookie");
    if (next) cookie = next.split(";")[0];
    const data = await res.json();
    assert.equal(
      expected ? res.status : res.ok,
      expected || true,
      op + " " + res.status + " " + (data.error || ""),
    );
    return data;
  };
}
test("From OPD to a released bed with authorization, collision and ledger checks", async () => {
  const admin = client(),
    desk = client(),
    doctor = client();
  await admin("records", undefined, 401);
  for (const [agent, role] of [
    [admin, "admin"],
    [desk, "reception"],
    [doctor, "doctor"],
  ]) {
    await agent("login", {
      email: role + "@meridian.test",
      password: secrets[role.toUpperCase() + "_PASSWORD"],
    });
  }
  await desk("doctor", {}, 403);
  await doctor("patient", {}, 403);
  await desk("consult", {}, 403);
  const p = {
    name: "Demo Test",
    age: 36,
    gender: "Other",
    phone: "0000000000",
    emergency: "Demo 0000000000",
    address: "Example Avenue",
  };
  await desk("patient", { ...p, age: -1 }, 422);
  const { id: patient } = await desk("patient", p);
  await desk("patient", { ...p, id: patient, age: 37 });
  const records = await admin("records");
  assert.equal(records.patients.find((x) => x.id === patient).age, 37);
  const available = records.beds.find(
    (b) =>
      b.state === "Available" &&
      !records.admissions.some(
        (a) => a.status === "Admitted" && a.bed === b.id,
      ),
  );
  const day = new Date(Date.now() + 86400000 * patient)
    .toISOString()
    .slice(0, 10);
  const booking = {
    patient,
    doctor: 1,
    at: day + "T09:00",
    reason: "Demo review",
  };
  const { id: visit } = await desk("booking", booking);
  await desk("booking", { ...booking, patient: 1 }, 409);
  await desk("status", { id: visit, status: "Confirmed" });
  await desk("status", { id: visit, status: "Checked-in" });
  const consultation = {
    visit,
    notes: "Demo",
    symptoms: "Demo",
    diagnosis: "Demo",
    advice: "Demo",
    prescription: ["Sample item"],
  };
  await doctor("consult", consultation);
  await doctor("consult", consultation, 409);
  const after = await doctor("records");
  assert.equal(after.visits.find((x) => x.id === visit).status, "Completed");
  assert.ok(after.visits.every((x) => x.doctor === 1));
  assert.equal(after.charges.length, 0);
  const stay = {
    patient,
    doctor: 1,
    bed: available.id,
    at: now(),
    reason: "Observation",
  };
  const { id: bill } = await desk("admit", stay);
  await desk("admit", { ...stay, patient: 1 }, 409);
  await admin("bed", available, 409);
  const release = {
    bill,
    at: now(),
    diagnosis: "Demo",
    summary: "Observation ended",
    advice: "Demo",
    followup: "Demo",
  };
  await admin("discharge", release, 409);
  await desk("charge", {
    bill,
    label: "Night",
    category: "Room / bed",
    rate: 100005,
    qty: 2,
  });
  await desk("charge", {
    bill,
    label: "Lab",
    category: "Lab",
    rate: 45000,
    qty: 1,
  });
  const pay = { bill, amount: 100000, reference: "", mode: "UPI" };
  await desk("payment", pay);
  await admin("discharge", release, 409);
  await desk("payment", { ...pay, amount: 145011 }, 409);
  const results = await Promise.allSettled(
    [1, 2].map(() => desk("payment", { ...pay, amount: 145010 })),
  );
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  await desk("discharge", release, 403);
  await admin("discharge", release);
  await admin("discharge", release, 409);
  await desk("payment", pay, 409);
  const end = await admin("records");
  assert.equal(end.admissions.find((x) => x.id === bill).status, "Discharged");
  assert.ok(
    !end.admissions.some(
      (x) => x.bed === available.id && x.status === "Admitted",
    ),
  );
  assert.ok(end.discharges.some((x) => x.bill === bill));
  await admin("logout", {});
  await admin("records", undefined, 401);
});
