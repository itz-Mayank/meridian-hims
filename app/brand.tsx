import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
export function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 40 40" width="39" height="39" fill="none">
        <path
          fill="#33d2bc"
          d="M13 5Q13 1 17 1H23Q27 1 27 5V13H35Q39 13 39 17V23Q39 27 35 27H27V35Q27 39 23 39H17Q13 39 13 35V27H5Q1 27 1 23V17Q1 13 5 13H13Z"
        />
        <path
          d="M2 21H11L16 15L21 26L26 19H38"
          stroke="#0b2540"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
      Meridian
    </div>
  );
}
function Hospital() {
  const trees = [25, 74, 132, 613, 680, 721];
  return (
    <svg viewBox="0 0 750 455" className="campus" aria-hidden="true">
      <defs>
        <linearGradient id="glass" x2="0.2" y2="1">
          <stop stopColor="#59b8c6" />
          <stop offset="1" stopColor="#204568" />
        </linearGradient>
        <linearGradient id="wall" x2=".9" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#9fc7d8" />
        </linearGradient>
        <pattern id="pane" width="27" height="34" patternUnits="userSpaceOnUse">
          <rect fill="url(#glass)" width="25" height="30" />
          <path d="M0 6H25" stroke="#b4e8ed" />
        </pattern>
      </defs>
      <circle cx="417" cy="303" r="287" fill="#1b415b" />
      <circle cx="417" cy="303" r="243" fill="#22526b" />
      <circle cx="554" cy="118" r="52" fill="#ffdda6" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <rect
          key={i}
          x={i * 69}
          y={210 + ((i * 37) % 75)}
          width="65"
          height="190"
          fill="#31627a"
        />
      ))}
      <path
        d="M0 365Q50 311 106 331T228 365L600 340Q683 286 750 340V455H0Z"
        fill="#167773"
      />
      <path d="M82 210H670V398H82Z" fill="url(#wall)" />
      {[225, 263, 301, 339].map((y) => (
        <rect key={y} x="94" y={y} width="565" height="24" fill="url(#pane)" />
      ))}
      <path fill="#729fb5" d="M241 391V124L300 91H516V400Z" />
      <path fill="url(#wall)" d="M290 91H516V400H290Z" />
      <path fill="url(#pane)" d="M313 171H493V390H313Z" />
      <path fill="#d1e9ed" d="M367 170H438V400H367Z" />
      <path fill="#04696d" d="M379 170H426V400H379Z" />
      <path d="M403 108V153M381 131H425" stroke="#059e93" strokeWidth="15" />
      <path fill="#749cab" d="M216 309H538L563 343H240Z" />
      <path fill="#fafdfd" d="M240 322H563V350H240Z" />
      <text
        x="402"
        y="342"
        textAnchor="middle"
        fill="#174164"
        fontWeight="bold"
        fontSize="15"
        letterSpacing="4"
      >
        MERIDIAN HOSPITAL
      </text>
      <path d="M261 350V397M542 350V397" stroke="#b0d6e5" strokeWidth="13" />
      <rect y="397" width="750" height="58" fill="#14665f" />
      <path fill="#81a6b5" d="M335 397H487L603 455H220Z" />
      {trees.map((x, i) => (
        <g
          key={x}
          transform={
            "translate(" + x + ",405) scale(" + (1 + (i % 3) * 0.25) + ")"
          }
        >
          <ellipse
            cy="-48"
            rx="22"
            ry="42"
            fill={i % 2 ? "#2fb698" : "#14987e"}
          />
          <path
            d="M0 0V-61M0 -31L-11 -44M0 -45L10 -57"
            stroke="#10445a"
            strokeWidth="4"
          />
        </g>
      ))}
      <g transform="translate(106 353)">
        <path d="M0 0H92V17H122L141 37V59H0Z" fill="white" />
        <path fill="#204869" d="M99 22H119L132 36H99Z" />
        <path stroke="#0fa291" strokeWidth="6" d="M0 43H140M41 9V32M30 20H52" />
        <circle cx="25" cy="57" r="12" fill="#122d45" />
        <circle cx="111" cy="57" r="12" fill="#122d45" />
      </g>
    </svg>
  );
}
export function Login({
  submit,
  busy,
  error,
}: {
  submit: (payload: object) => void;
  busy: boolean;
  error: string;
}) {
  const [email, set] = useState("admin@meridian.test"),
    [show, toggle] = useState(false);
  return (
    <main className="login">
      <section>
        <Brand />
        <div>
          <h1>
            Connected care,
            <br />
            <em>from desk to discharge.</em>
          </h1>
          <p>Meridian Hospital Information System</p>
        </div>
        <Hospital />
      </section>
      <article>
        <div>
          <div className="mobilebrand">
            <Brand />
          </div>
          <h1>Staff sign in</h1>
          <p>Access your hospital workspace.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <div className="roles">
              {["Admin", "Reception", "Doctor"].map((role) => (
                <button
                  type="button"
                  key={role}
                  className={
                    email === role.toLowerCase() + "@meridian.test"
                      ? "selected"
                      : ""
                  }
                  onClick={() => set(role.toLowerCase() + "@meridian.test")}
                >
                  {role}
                </button>
              ))}
            </div>
            <label>
              Email address
              <div className="withIcon">
                <Mail />
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => set(e.target.value)}
                />
              </div>
            </label>
            <label>
              Password
              <div className="withIcon">
                <LockKeyhole />
                <input
                  required
                  type={show ? "text" : "password"}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  name="password"
                />
                <button
                  className="icon"
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => toggle(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error && <div role="alert">{error}</div>}
            <button disabled={busy} className="primary">
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <small>
            <ShieldCheck /> Evaluation only · Use fictional data
          </small>
        </div>
      </article>
    </main>
  );
}
