import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const text = ["ADMIN", "RECEPTION", "DOCTOR"]
  .map((role) => role + "_PASSWORD=" + randomBytes(15).toString("base64url"))
  .join("\n");
writeFileSync(".dev.vars", text + "\n", { flag: "wx", mode: 0o600 });
console.log(
  "Local demo passwords created in .dev.vars. Read them there and keep that file private.",
);
