import { day, slots } from "../app/model";

const encoder = new TextEncoder();
const hex = (data: ArrayBuffer) =>
  Array.from(new Uint8Array(data), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
export const sha = async (value: string) =>
  hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
export async function digest(
  password: string,
  salt: string = crypto.randomUUID(),
) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return salt + "." + hex(bits);
}

const clinicians = [
  ["Ananya Rao", "Cardiology", "Interventional cardiology"],
  ["Vikram Shah", "Orthopedics", "Joint care"],
  ["Meera Iyer", "General Medicine", "Internal medicine"],
  ["Arjun Malhotra", "Neurology", "Neuromuscular care"],
  ["Sara Thomas", "Pediatrics", "Child development"],
  ["Nikhil Bose", "Dermatology", "Clinical dermatology"],
];
const first =
  "Aarav Priya Rohan Sneha Kabir Aditi Rajesh Neha Karan Divya Rahul Ishita Dev Anjali Omar Kavya Sameer Riya Vivek Pooja Nitin Nisha Amit Tara".split(
    " ",
  );
const last =
  "Sharma Patel Kumar Joshi Singh Mehta Desai Nair Verma Shah Reddy Gupta Jain Kapoor Khan Rao Iyer Malhotra Chandra Bhat Banerjee Sinha Bose Menon".split(
    " ",
  );
const reasons = [
  "Routine review",
  "Joint discomfort",
  "Annual checkup",
  "Headache",
  "Follow-up",
  "Skin irritation",
];
export async function seed(db: D1Database, secrets: Record<string, string>) {
  if (await db.prepare("SELECT id FROM users LIMIT 1").first()) return;
  const statements: D1PreparedStatement[] = [];
  function rows(table: string, values: (number | string | null)[][]) {
    const size = values[0].length,
      chunk = Math.floor(96 / size);
    for (let i = 0; i < values.length; i += chunk) {
      const part = values.slice(i, i + chunk);
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO " +
              table +
              " VALUES " +
              part.map((row) => "(" + row.map(() => "?") + ")").join(),
          )
          .bind(...part.flat()),
      );
    }
  }
  rows(
    "doctors",
    clinicians.map((d, i) => [i + 1, ...d, "08:00", "20:00"]),
  );
  const roles = ["Admin", "Reception", "Doctor"];
  rows(
    "users",
    await Promise.all(
      roles.map(async (role, i) => {
        const pass = secrets[role.toUpperCase() + "_PASSWORD"];
        if (!pass || pass.length < 12) throw Error("Missing configuration");
        return [
          i + 1,
          ["Aarav Mehta", "Maya Sen", "Ananya Rao"][i],
          role.toLowerCase() + "@meridian.test",
          role,
          await digest(pass),
          i === 2 ? 1 : null,
        ];
      }),
    ),
  );
  rows(
    "patients",
    Array.from({ length: 96 }, (_, i) => [
      i + 1,
      first[i % 24] + " " + last[(i + Math.floor(i / 24) * 5) % 24],
      20 + ((i * 7) % 55),
      i % 2 ? "Female" : "Male",
      "00000" + (11000 + i),
      12 + i + " Demo Lane, Pune",
      "Family · 00000" + (22000 + i),
      day(-32 + (i % 31)),
    ]),
  );
  rows(
    "beds",
    Array.from({ length: 40 }, (_, i) => [
      i + 1,
      ["General", "Private", "ICU", "Surgical"][Math.floor(i / 10)],
      String(101 + Math.floor(i / 2)),
      String.fromCharCode(65 + Math.floor(i / 10)) +
        "-" +
        String((i % 10) + 1).padStart(2, "0"),
      [7, 25, 39].includes(i)
        ? "Cleaning"
        : [18, 38].includes(i)
          ? "Maintenance"
          : "Available",
    ]),
  );
  const visits: (string | number)[][] = [],
    consults: (string | number)[][] = [];
  for (let n = -13; n <= 7; n++) {
    const count =
      n > 0
        ? 12 + ((n * 3) % 8)
        : [12, 19, 15, 24, 17, 21, 14, 16, 23, 18, 28, 21, 26, 20][n + 13];
    for (let j = 0; j < count; j++) {
      const k = j % 6,
        id = visits.length + 1;
      const state =
        n > 0
          ? j % 3
            ? "Booked"
            : "Confirmed"
          : n < 0
            ? "Completed"
            : [
                "Checked-in",
                "Confirmed",
                "Booked",
                "Confirmed",
                "Checked-in",
                "Booked",
                "Completed",
              ][j % 7];
      visits.push([
        id,
        ((96 + j - 7 * n) % 96) + 1,
        k + 1,
        clinicians[k][1],
        day(n) + "T" + slots[17 + (j % 23)],
        reasons[k],
        state,
      ]);
      if (state === "Completed")
        consults.push([
          id,
          "Routine observation",
          "Review recorded for demonstration.",
          reasons[k],
          "Follow-up arranged.",
          "[]",
        ]);
    }
  }
  rows("visits", visits);
  rows("consults", consults);
  const occupied = [
    1, 2, 4, 5, 6, 7, 9, 11, 13, 14, 17, 18, 20, 21, 22, 24, 25, 27, 31, 32, 33,
    35, 37, 38,
  ];
  rows(
    "admissions",
    occupied.map((b, i) => [
      i + 1,
      26 + i,
      (i % 6) + 1,
      clinicians[i % 6][1],
      b,
      day(
        -[
          0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 3, 4, 4, 4, 5, 5, 6, 6, 6, 6, 7, 8,
          9,
        ][i],
      ) + "T07:30",
      "Observation",
      "Admitted",
    ]),
  );
  rows(
    "charges",
    occupied.map((_, i) => [
      i + 1,
      i + 1,
      "Room / bed",
      "Daily bed charge",
      180000,
      1 + (i % 3),
    ]),
  );
  rows(
    "payments",
    Array.from({ length: 14 }, (_, i) => [
      i + 1,
      i + 1,
      i < 10 ? 180000 * (1 + (i % 3)) : 90000,
      "UPI",
      "DEMO-" + i,
      day() + "T08:00",
    ]),
  );
  await db.batch(statements);
}
