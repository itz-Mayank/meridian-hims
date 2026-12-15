import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  BedDouble,
  Users,
  CalendarDays,
  IndianRupee,
  ClipboardPlus,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { day, invoice, money, type Data } from "./model";

function Metric({
  icon: Icon,
  label,
  value,
  meta,
  color,
  click,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  meta: string;
  color: string;
  click: () => void;
}) {
  return (
    <button className={"card metric " + color} onClick={click}>
      <span>
        <i>
          <Icon />
        </i>
        {label}
      </span>
      <strong>{value}</strong>
      <small>{meta}</small>
    </button>
  );
}
export function Overview({
  data: d,
  go,
}: {
  data: Data;
  go: (s: string) => void;
}) {
  const [range, set] = useState(7);
  const active = d.admissions.filter((a) => a.status === "Admitted"),
    today = d.visits.filter(
      (a) => a.at.startsWith(day()) && a.status !== "Cancelled",
    );
  const debt = d.admissions.map((x) => invoice(d, x.id).due).filter(Boolean);
  const disabled = d.beds.filter((x) => x.state !== "Available").length;
  const total = d.beds.length,
    free = total - active.length - disabled;
  const graph = Array.from({ length: range }, (_, i) => {
    const dt = day(i + 1 - range);
    return {
      name: new Date(dt + "T12:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
      Appointments: d.visits.filter(
        (v) => v.at.startsWith(dt) && v.status !== "Cancelled",
      ).length,
      Admissions: d.admissions.filter((a) => a.at.startsWith(dt)).length,
    };
  });
  const segments = [
    ["Occupied", active.length, "#07998c"],
    ["Available", free, "#699afa"],
    [
      "Cleaning",
      d.beds.filter((b) => b.state === "Cleaning").length,
      "#f7b453",
    ],
    [
      "Maintenance",
      d.beds.filter((b) => b.state === "Maintenance").length,
      "#cbd5e1",
    ],
  ] as const;
  let angle = 0;
  return (
    <>
      <div className="metrics">
        <Metric
          icon={Users}
          label="Total patients"
          value={d.patients.length}
          meta={
            d.patients.filter((p) => p.created.startsWith(day())).length +
            " registered today"
          }
          color="blue"
          click={() => go("Patients")}
        />
        <Metric
          icon={CalendarDays}
          label="Today’s appointments"
          value={today.length}
          meta={
            today.filter((a) => a.status === "Checked-in").length +
            " checked in"
          }
          color="teal"
          click={() => go("Appointments")}
        />
        <Metric
          icon={BedDouble}
          label="Active admissions"
          value={active.length}
          meta={free + " beds available"}
          color="purple"
          click={() => go("Admissions")}
        />
        <Metric
          icon={IndianRupee}
          label="Pending dues"
          value={money(debt.reduce((s, x) => s + x, 0))}
          meta={debt.length + " outstanding bills"}
          color="orange"
          click={() => go("Billing")}
        />
      </div>
      <div className="charts">
        <article className="card">
          <div className="bar">
            <h2>Patient activity</h2>
            <select
              aria-label="Chart range"
              value={range}
              onChange={(e) => set(+e.target.value)}
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
            </select>
          </div>
          <div className="legend">
            <span>
              <b style={{ background: "#07998c" }} />
              Appointments
            </span>
            <span>
              <b style={{ background: "#699afa" }} />
              Admissions
            </span>
          </div>
          <div className="graph">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={graph}
                margin={{ left: -21, right: 20, top: 8, bottom: 0 }}
              >
                <defs>
                  {["#07998c", "#699afa"].map((c, i) => (
                    <linearGradient
                      id={"g" + i}
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="1"
                      key={i}
                    >
                      <stop stopColor={c} stopOpacity=".24" />
                      <stop offset="1" stopColor={c} stopOpacity=".015" />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  stroke="#e0e7ed"
                />
                <XAxis
                  dataKey="name"
                  fontSize={12}
                  tickMargin={9}
                  axisLine={false}
                  tickLine={false}
                  stroke="#66768e"
                />
                <YAxis
                  tickLine={false}
                  allowDecimals={false}
                  stroke="#66768e"
                  axisLine={false}
                  fontSize={12}
                />
                <Tooltip contentStyle={{ fontSize: 14, borderRadius: 10 }} />
                {["Appointments", "Admissions"].map((k, i) => (
                  <Area
                    isAnimationActive={false}
                    key={k}
                    type="monotone"
                    stroke={i ? "#699afa" : "#07998c"}
                    strokeWidth={3}
                    fill={"url(#g" + i + ")"}
                    dataKey={k}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="card occupancy">
          <div className="bar">
            <h2>Bed occupancy</h2>
            <button className="link" onClick={() => go("Beds")}>
              View beds
            </button>
          </div>
          <div className="ringbox">
            <div className="ring">
              <svg viewBox="0 0 120 120">
                {segments.map(([s, n, c]) => {
                  const start = angle;
                  angle += (100 * n) / total;
                  return (
                    <circle
                      key={s}
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      strokeWidth="15"
                      stroke={c}
                      pathLength="100"
                      strokeDasharray={
                        Math.max(0, (100 * n) / total - 0.65) + " 100"
                      }
                      strokeDashoffset={-start}
                      transform="rotate(-90 60 60)"
                    />
                  );
                })}
              </svg>
              <div>
                <strong>{Math.round((active.length * 100) / total)}%</strong>
                <small>Occupied</small>
              </div>
            </div>
            <div className="key">
              {segments.map(([s, n, c]) => (
                <span key={s}>
                  <b style={{ background: c }} />
                  {s}
                  <strong>{n}</strong>
                </span>
              ))}
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
