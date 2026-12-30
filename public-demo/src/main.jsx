import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { api, principalExists } from "./demo-api.js";
const icons = {
  home: "M3 10l9-7 9 7v10h-7v-7h-4v7H3z",
  jobs: "M3 7h18v14H3zM8 7V3h8v4M3 13h18",
  apps: "M5 3h14v18H5zM8 8h8M8 12h8M8 16h6",
  chart: "M3 20h18M6 17v-6M12 17V4M18 17v-9",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-3a8 8 0 0 1 16 0v3",
  out: "M10 3H4v18h6M10 12h12M18 8l4 4-4 4",
  arrow: "M4 12h15M13 6l6 6-6 6",
  plus: "M12 4v16M4 12h16",
  check: "M5 12l4 4 10-10",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15 15l6 6",
};
function Icon({ name, size = 20 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name] || icons.home} />
    </svg>
  );
}
function Brand() {
  return (
    <div className="brand">
      <div className="logo">
        <svg viewBox="0 0 44 44" width="34" height="34" fill="none">
          <path
            d="M5 18 22 8 39 18 22 28 5 18Z"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M12 23v10c5 4 15 4 20 0V23M39 18v10"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div>
        <strong>
          PLACEMENT<span>HUB</span>
        </strong>
        <small>CAMPUS CAREER WORKSPACE</small>
      </div>
    </div>
  );
}
function AccountFields({ form, setForm }) {
  const fields = [
    ["name", "Demo name", "text", "name"],
    ["email", "Demo email", "email", "email"],
    ["department", "Demo department (optional)", "text", "organization"],
    ["password", "Password", "password", "new-password"],
    ["confirmPassword", "Confirm password", "password", "new-password"],
  ];
  return fields.map(([key, label, type, auto]) => (
    <label key={key}>
      {label}
      <input
        type={type}
        autoComplete="off"
        placeholder={key === "email" ? "name@demo.invalid" : key === "name" ? "Demo alias" : undefined}
        required={key !== "department"}
        minLength={type === "password" ? 8 : undefined}
        maxLength={type === "password" ? 128 : key === "email" ? 180 : 100}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  ));
}
const newAccount = () => ({
  name: "",
  email: "",
  department: "",
  password: "",
  confirmPassword: "",
});
function Signup({ onCreated, back }) {
  const [form, setForm] = useState(newAccount);
  const [role, setRole] = useState(() => principalExists() ? "student" : "principal");
  const [busy, setBusy] = useState(false), [error,setError] = useState("");
  const isPrincipal = role === "principal";
  async function submit(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      await api("signup","POST",{...form,role});
      onCreated(form.email,isPrincipal ? "Principal account created. Please sign in." : "Student account created. Please sign in.");
    } catch(e) { setError(e.message); } finally { setBusy(false); }
  }
  return <div className="signup-box">
    <span className="eyebrow">SIGN UP · PUBLIC DEMO</span>
    <h2>Create {isPrincipal ? "Principal" : "student"} account</h2>
    <p>Choose the type of account you want to register.</p>
    <div className="role-choice signup-role">
      {!principalExists() && <button className={isPrincipal?"selected-role":""} type="button" aria-pressed={isPrincipal} onClick={()=>{setRole("principal");setError("");}}><Icon name="jobs"/> Principal</button>}
      <button className={!isPrincipal?"selected-role":""} type="button" aria-pressed={!isPrincipal} onClick={()=>{setRole("student");setError("");}}><Icon name="user"/> Student</button>
    </div>
    <p className="signup-detail">{principalExists() ? "The Principal account is already registered. Only the Principal can add Placement Coordinator accounts." : isPrincipal ? "The first Principal registration creates the only administrator. After signing in, the Principal can create Placement Coordinator accounts." : "Register a student account to browse demo opportunities and track submitted applications."}</p>
    <form onSubmit={submit}>
      <AccountFields form={form} setForm={setForm}/>
      <small className="password-hint">Use a fictional email ending in .invalid and a made-up password (8–128 characters). All accounts disappear on page refresh. Never enter real personal data.</small>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy?"Creating account…":"Create account"} <Icon name="arrow"/></button>
    </form>
    <p className="auth-switch">Already registered? <button type="button" className="textbutton" onClick={back}>Sign in</button></p>
  </div>
}

function Login({ onLogin, initialMode = "signup" }) {
  const [mode, setMode] = useState(initialMode),
    [notice, setNotice] = useState("");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function signin(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("login", "POST", { email, password });
      await onLogin();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <section className="login-art">
        <Brand />
        <div className="login-copy">
          <div className="eyebrow light">CAMPUS PLACEMENTS, SIMPLIFIED</div>
          <h1>
            From campus
            <br />
            to <em>career.</em>
          </h1>
          <p>
            Discover opportunities, track applications, and explore historical
            placement insights in one connected workspace.
          </p>
          <div className="login-stats login-features">
            <article>
              <Icon name="jobs" size={24} />
              <b>Discover</b>
              <small>Campus opportunities</small>
            </article>
            <article>
              <Icon name="apps" size={24} />
              <b>Apply</b>
              <small>Manage applications</small>
            </article>
            <article>
              <Icon name="chart" size={24} />
              <b>Track</b>
              <small>Career insights</small>
            </article>
          </div>
        </div>
        <div className="orbit one" />
        <div className="orbit two" />
        <footer>PlacementHub · Academic portfolio project</footer>
      </section>
      <section className="login-form">
        <div className="login-box">
          {mode === "signup" ? (
            <Signup
              back={() => setMode("signin")}
              onCreated={(email, message) => {
                setEmail(email);
                setPassword("");
                setError("");
                setNotice(message);
                setMode("signin");
              }}
            />
          ) : (
            <>
              <span className="eyebrow">WELCOME · PUBLIC DEMO</span>
              <h2>Sign in to your workspace</h2>
              <p>
                Enter the demo email and password you registered. Principal, Placement Coordinator, and Student accounts sign in here.
              </p>
              {notice && (
                <p className="success" role="status">
                  {notice}
                </p>
              )}
              <form onSubmit={signin}>
                <label>
                  Demo email
                  <input
                    type="email"
                    placeholder="name@demo.invalid" value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="off"
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    placeholder="Made-up demo password" value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="off"
                  />
                </label>
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
                <button className="primary" disabled={busy}>
                  {busy ? "Signing in..." : "Sign in"}
                  <Icon name="arrow" />
                </button>
              </form>
              <p className="auth-switch">
                New to PlacementHub?{" "}
                <button
                  type="button"
                  className="textbutton"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                    setNotice("");
                  }}
                >
                  Create account
                </button>
              </p>
              <p className="micro">
                This public demo resets on page refresh; test accounts, opportunities and applications stay in this tab only. Do not use your real email or password. Dataset values are historical;
                opportunities and applications are managed separately.
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
const num = (x) => Number(x).toLocaleString("en-IN");
function Metric({ label, value, caption, accent = "" }) {
  return (
    <article className={"metric " + accent}>
      <small>{label}</small>
      <strong>{value}</strong>
      <p>{caption}</p>
    </article>
  );
}
function Status({ value }) {
  return (
    <span className={"status " + value.toLowerCase().replaceAll(" ", "-")}>
      {value}
    </span>
  );
}
function Empty({ title, desc, action }) {
  return (
    <div className="empty">
      <div>
        <Icon name="jobs" size={30} />
      </div>
      <h3>{title}</h3>
      <p>{desc}</p>
      {action}
    </div>
  );
}
const STATES = [
  "Applied",
  "Under review",
  "Interview scheduled",
  "Offer received",
  "Closed",
];
function Breakdown({ title, items }) {
  return (
    <article className="panel">
      <h3>{title}</h3>
      <p>Placed / total records in each group</p>
      <div className="bar-group">
        {items.map((i) => (
          <div className="bar-row" key={i.label}>
            <div>
              <span>{i.label}</span>
              <b>
                {i.placed} / {i.total}
              </b>
            </div>
            <div className="track">
              <i style={{ width: (100 * i.placed) / i.total + "%" }} />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
function Analytics({ a }) {
  return (
    <>
      <div className="section-title">
        <div>
          <div className="eyebrow">DATASET INSIGHTS</div>
          <h2>Historical placement analytics</h2>
          <p>
            Real Kaggle cohort, separate from the temporary demo applications.
          </p>
        </div>
        <a className="secondary" href={a.url} target="_blank" rel="noreferrer">
          Dataset source <Icon name="arrow" size={16} />
        </a>
      </div>
      <div className="metrics">
        <Metric
          label="Total records"
          value={a.total}
          caption="Historical cohort"
        />
        <Metric
          label="Placed"
          value={a.placed}
          caption={a.placementRate + "% placement rate"}
          accent="green"
        />
        <Metric
          label="Not placed"
          value={a.notPlaced}
          caption="Historical outcome"
        />
        <Metric
          label="Median reported salary"
          value={num(a.medianSalary)}
          caption={a.reportedSalaryCount + " salary records"}
        />
      </div>
      <div className="grid2">
        <article className="panel donut-panel">
          <h3>Placement outcome</h3>
          <p>Actual historical status counts</p>
          <div className="donut-row">
            <div
              className="donut"
              style={{
                background:
                  "conic-gradient(#0c966f 0 " +
                  a.placementRate +
                  "%,#e4e9f0 " +
                  a.placementRate +
                  "% 100%)",
              }}
            >
              <div>
                <b>{a.placementRate}%</b>
                <small>PLACED</small>
              </div>
            </div>
            <div className="legend">
              <span>
                <i className="green-dot" />
                Placed <b>{a.placed}</b>
              </span>
              <span>
                <i />
                Not placed <b>{a.notPlaced}</b>
              </span>
            </div>
          </div>
        </article>
        <Breakdown title="Degree stream" items={a.byDegree} />
        <Breakdown title="MBA specialisation" items={a.bySpecialisation} />
        <Breakdown title="Work experience" items={a.byExperience} />
        <article className="panel">
          <h3>Reported salary distribution</h3>
          <p>Placed records with a reported salary</p>
          {a.salaryBands.map((i) => (
            <div className="bar-row" key={i.label}>
              <div>
                <span>{i.label}</span>
                <b>{i.count}</b>
              </div>
              <div className="track">
                <i
                  style={{
                    width: (100 * i.count) / a.reportedSalaryCount + "%",
                  }}
                />
              </div>
            </div>
          ))}
        </article>
        <article className="panel">
          <h3>Data provenance</h3>
          <p>
            <b>{a.source}</b>
          </p>
          <p>{a.file}</p>
          <p>
            Mean reported salary: {num(a.meanSalary)}
            <br />
            Maximum reported salary: {num(a.highestSalary)}
          </p>
          <p>
            Anonymous historical observations, not a current vacancy feed. No
            individual prediction, candidate ranking, or automated selection.
          </p>
          <a href={a.url} target="_blank" rel="noreferrer">
            Open Kaggle dataset →
          </a>
        </article>
      </div>
    </>
  );
}
function Jobs({ data, officer, update, go }) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [adding, setAdding] = useState(false),
    [form, setForm] = useState({
      company: "",
      title: "",
      location: "",
      package: "",
      deadline: "",
      description: "",
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  let jobs = data.jobs.filter(
    (j) =>
      (j.company + " " + j.title + " " + j.location)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "all" || (filter === "open" ? j.open : !j.open)),
  );
  async function action(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
      await update();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-title">
        <div>
          <div className="eyebrow">OPPORTUNITIES</div>
          <h2>
            {officer ? "Manage placement drives" : "Explore opportunities"}
          </h2>
          <p>
            {officer
              ? "Add a demo opportunity to this browser session."
              : "Browse opportunities added in this demo session."}
          </p>
        </div>
        {officer && (
          <button className="primary" onClick={() => setAdding(!adding)}>
            <Icon name="plus" /> {adding ? "Cancel" : "Add opportunity"}
          </button>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {adding && officer && (
        <form
          className="panel editform"
          onSubmit={(e) => {
            e.preventDefault();
            action(async () => {
              await api("jobs", "POST", form);
              setAdding(false);
              setForm({
                company: "",
                title: "",
                location: "",
                package: "",
                deadline: "",
                description: "",
              });
            });
          }}
        >
          <h3>New placement opportunity</h3>
          <div className="form-grid">
            {[
              ["company", "Company"],
              ["title", "Role"],
              ["location", "Location"],
              ["package", "Compensation (optional)"],
              ["deadline", "Application deadline"],
            ].map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  type={k === "deadline" ? "date" : "text"}
                  required={k !== "package"}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="wide">
              Job description
              <textarea
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
          </div>
          <button className="primary" disabled={busy}>
            Save demo opportunity
          </button>
        </form>
      )}
      <div className="toolbar">
        <label className="search">
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roles, companies, locations"
          />
        </label>
        {officer && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        )}
        <span>{jobs.length} opportunities</span>
      </div>
      {!jobs.length ? (
        <Empty
          title="No opportunities yet"
          desc="The Kaggle dataset contains historical placement outcomes, not active job vacancies."
          action={
            officer ? (
              <button className="primary" onClick={() => setAdding(true)}>
                Add an opportunity
              </button>
            ) : (
              <button className="secondary" onClick={() => go("analytics")}>
                Explore historical placement data
              </button>
            )
          }
        />
      ) : (
        <div className="job-grid">
          {jobs.map((j) => {
            let applied = data.applications.some((a) => a.job_id === j.id);
            return (
              <article className="job panel" key={j.id}>
                <div className="jobhead">
                  <span className="companyicon">
                    {j.company.slice(0, 2).toUpperCase()}
                  </span>
                  <Status value={j.open ? "Open" : "Closed"} />
                </div>
                <h3>{j.title}</h3>
                <b className="company">{j.company}</b>
                <p>
                  {j.location} · {j.package || "Compensation not specified"}
                </p>
                <p>{j.description}</p>
                <small>Deadline: {j.deadline}</small>
                {officer ? (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      action(() =>
                        api("jobs/" + j.id, "PATCH", { open: !j.open }),
                      )
                    }
                  >
                    {j.open ? "Close posting" : "Reopen posting"}
                  </button>
                ) : (
                  <button
                    className="primary"
                    disabled={busy || applied}
                    onClick={() =>
                      action(() => api("applications", "POST", { jobId: j.id }))
                    }
                  >
                    {applied ? "Applied" : "Apply in demo"}{" "}
                    <Icon name={applied ? "check" : "arrow"} />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
function Applications({ data, officer, update, go }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function change(id, status) {
    setBusy(true);
    setError("");
    try {
      await api("applications/" + id, "PATCH", { status });
      await update();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-title">
        <div>
          <div className="eyebrow">APPLICATION TRACKER</div>
          <h2>{officer ? "Review applications" : "My applications"}</h2>
          <p>
            {officer
              ? "Update workflow status manually for submitted applications."
              : "Track each opportunity you applied to."}
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!data.applications.length ? (
        <Empty
          title="No applications yet"
          desc="Applications will appear here after a student submits an application."
          action={
            <button className="secondary" onClick={() => go("jobs")}>
              View opportunities
            </button>
          }
        />
      ) : (
        <article className="panel tablewrap">
          <table>
            <thead>
              <tr>
                <th>Company / role</th>
                {officer && <th>Student</th>}
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.applications.map((a) => (
                <tr key={a.id}>
                  <td>
                    <b>{a.title}</b>
                    <small>{a.company}</small>
                  </td>
                  {officer && (
                    <td>
                      {a.student}
                      <small>{a.student_email}</small>
                    </td>
                  )}
                  <td>{a.created?.slice(0, 10)}</td>
                  <td>
                    {officer ? (
                      <select
                        disabled={busy}
                        value={a.status}
                        onChange={(e) => change(a.id, e.target.value)}
                      >
                        {STATES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <Status value={a.status} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      )}
    </>
  );
}
function Profile({ data, update }) {
  const [form, setForm] = useState({
      name: data.user.name,
      department: data.user.department,
      skills: data.user.skills,
    }),
    [notice, setNotice] = useState("");
  return (
    <>
      <div className="section-title">
        <div>
          <div className="eyebrow">ACCOUNT</div>
          <h2>My profile</h2>
          <p>Edit your demo alias. Do not enter real personal information.</p>
        </div>
      </div>
      <form
        className="panel editform"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("profile", "PUT", form);
            await update();
            setNotice("Demo profile saved.");
          } catch (e) {
            setNotice(e.message);
          }
        }}
      >
        <div className="profile-head">
          <div className="avatar large">
            {data.user.role === "principal" ? "PR" : data.user.role === "officer" ? "PC" : "ST"}
          </div>
          <div>
            <h3>
              {data.user.name === "Placement officer"
                ? "Placement Coordinator"
                : data.user.name}
            </h3>
            <p>{data.user.email}</p>
          </div>
        </div>
        <div className="form-grid">
          {[
            ["name", "Demo alias"],
            ["department", "Department"],
            ["skills", "Skills"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                value={form[k]}
                required={k === "name"}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <button className="primary">Save profile</button>
        <p role="status">{notice}</p>
      </form>
    </>
  );
}
function Home({ data, officer, go }) {
  let a = data.analytics;
  return (
    <>
      <div className="hero">
        <div>
          <div className="eyebrow light">YOUR CAMPUS CAREER CENTER</div>
          <h1>
            {officer ? "Placement overview" : "Your next chapter starts here."}
          </h1>
          <p>
            {officer
              ? "Manage placement opportunities and track submitted applications."
              : "Explore campus opportunities and keep your application progress organized."}
          </p>
          <button className="hero-action" onClick={() => go("jobs")}>
            {officer ? "Manage opportunities" : "Explore opportunities"}{" "}
            <Icon name="arrow" />
          </button>
        </div>
        <div className="hero-decoration">
          <span>↗</span>
          <i />
          <i />
        </div>
      </div>
      <div className="metrics">
        <Metric
          label="Demo opportunities"
          value={
            data.jobs.filter(
              (j) =>
                j.open && j.deadline >= new Date().toISOString().slice(0, 10),
            ).length
          }
          caption="Demo records"
        />
        <Metric
          label={officer ? "Applications received" : "My applications"}
          value={data.applications.length}
          caption="Demo applications"
        />
        <Metric
          label="Interviews scheduled"
          value={
            data.applications.filter((x) => x.status === "Interview scheduled")
              .length
          }
          caption="Current workflow"
        />
        <Metric
          label="Historical placement rate"
          value={a.placementRate + "%"}
          caption="Kaggle dataset"
          accent="green"
        />
      </div>
      <div className="grid2">
        <article className="panel">
          <div className="panel-top">
            <h3>Application overview</h3>
            <button className="textbutton" onClick={() => go("apps")}>
              View all →
            </button>
          </div>
          {data.applications.length ? (
            data.applications.slice(0, 4).map((x) => (
              <div className="minirow" key={x.id}>
                <div>
                  <b>{x.title}</b>
                  <small>{x.company}</small>
                </div>
                <Status value={x.status} />
              </div>
            ))
          ) : (
            <p className="blank">
              No applications. Submit an application to start tracking.
            </p>
          )}
        </article>
        <article className="panel">
          <div className="panel-top">
            <h3>Kaggle placement data</h3>
            <button className="textbutton" onClick={() => go("analytics")}>
              View analytics →
            </button>
          </div>
          <div className="snapshot">
            <div>
              <b>{a.total}</b>
              <small>Records</small>
            </div>
            <div>
              <b>{a.placed}</b>
              <small>Placed</small>
            </div>
            <div>
              <b>{a.notPlaced}</b>
              <small>Not placed</small>
            </div>
          </div>
          <div className="track">
            <i style={{ width: a.placementRate + "%" }} />
          </div>
          <p>Historical cohort analysis; not a prediction for any student.</p>
        </article>
      </div>
    </>
  );
}
function Coordinators({ data, update }) {
  const [form, setForm] = useState(newAccount),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [adding, setAdding] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api("officers", "POST", form);
      await update();
      setForm(newAccount());
      setAdding(false);
      setNotice(
        "Demo coordinator added. Sign outs to use it.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-title">
        <div>
          <div className="eyebrow">ACCESS MANAGEMENT</div>
          <h2>Manage coordinators</h2>
          <p>
            Use a fictional .invalid email and a made-up password. Only the Principal can create additional
            Placement Coordinator accounts.
          </p>
        </div>
        <button
          className="primary"
          onClick={() => {
            setAdding(!adding);
            setError("");
            setNotice("");
          }}
        >
          <Icon name="plus" /> {adding ? "Cancel" : "Add coordinator"}
        </button>
      </div>
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      {adding && (
        <form className="panel editform" onSubmit={submit}>
          <h3>Create Placement Coordinator account</h3>
          <div className="form-grid">
            <AccountFields form={form} setForm={setForm} />
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Creating..." : "Create coordinator"}
          </button>
        </form>
      )}
      <article className="panel tablewrap">
        <h3>Principal & Placement Coordinators</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Demo email</th>
              <th>Department</th>
              <th>Access</th>
            </tr>
          </thead>
          <tbody>
            {data.officers.map((o) => (
              <tr key={o.id}>
                <td>
                  <b>
                    {o.name === "Placement officer"
                      ? "Placement Coordinator"
                      : o.name}
                  </b>
                </td>
                <td>{o.email}</td>
                <td>{o.department || "—"}</td>
                <td>
                  <Status
                    value={
                      o.role === "principal"
                        ? "Principal"
                        : "Coordinator"
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </>
  );
}

function App() {
  const [data, setData] = useState(null),
    [loaded, setLoaded] = useState(false),
    [page, setPage] = useState("home"),
    [err, setErr] = useState(""),
    [authMode,setAuthMode] = useState("signup");
  async function load() {
    const d = await api("state");
    setData(d);
  }
  useEffect(() => {
    load()
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  if (!loaded) return <div className="loader">Loading PlacementHub...</div>;
  if (!data)
    return (
      <Login initialMode={authMode}
        onLogin={async () => {
          await load();
          setPage("home");
        }}
      />
    );
  const principal = data.user.role === "principal";
  const officer = principal || data.user.role === "officer";
  const roleLabel = principal ? "Principal" : officer ? "Placement Coordinator" : "Student";
  let nav = [
    ["home", "Overview"],
    ["jobs", officer ? "Manage opportunities" : "Opportunities"],
    ["apps", officer ? "Applications" : "My applications"],
    ["chart", "Historical analytics"],
    ["user", "My profile"],
  ];
  if (data.canManageOfficers) nav.splice(4, 0, ["plus", "Manage coordinators"]);
  let pages = {
    home: "home",
    jobs: "jobs",
    apps: "apps",
    chart: "analytics",
    user: "profile",
    plus: "coordinators",
  };
  function go(p) {
    setPage(p);
    setErr("");
    window.scrollTo(0, 0);
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <span className="nav-label">WORKSPACE</span>
        <nav>
          {nav.map(([ic, label]) => (
            <button
              key={ic}
              className={page === pages[ic] ? "active" : ""}
              onClick={() => go(pages[ic])}
            >
              <Icon name={ic} />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <small>PUBLIC DEMO</small>
          <p>
            <span className="led" />{" "}
            {roleLabel + " access"}
          </p>
          <button
            className="logout"
            onClick={async () => {
              try {
                await api("logout", "POST", {});
                setAuthMode("signin");
                setData(null);
              } catch (e) {
                setErr(e.message);
              }
            }}
          >
            <Icon name="out" /> Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <header>
          <div>
            <small>PLACEMENT PORTAL</small>
            <strong>{nav.find((x) => pages[x[0]] === page)?.[1]}</strong>
          </div>
          <div className="header-user">
            <span className="pill">Public demo</span>
            <div className="avatar">{principal ? "PR" : officer ? "PC" : "ST"}</div>
            <div>
              <b>
                {data.user.name === "Placement officer"
                  ? "Placement Coordinator"
                  : data.user.name}
              </b>
              <small>{roleLabel}</small>
            </div>
          </div>
        </header>
        <section className="content"><div className="demo-session-note"><b>Temporary demo session</b><b className="demo-role-badge">{roleLabel + " access"}</b><span>Data stays in this page only. Sign outs to test the workflow; refresh to reset. Never enter real student or personal data.</span></div>
          {err && <p className="error">{err}</p>}
          {page === "home" ? (
            <Home data={data} officer={officer} go={go} />
          ) : page === "jobs" ? (
            <Jobs data={data} officer={officer} update={load} go={go} />
          ) : page === "apps" ? (
            <Applications data={data} officer={officer} update={load} go={go} />
          ) : page === "coordinators" && data.canManageOfficers ? (
            <Coordinators data={data} update={load} />
          ) : page === "analytics" ? (
            <Analytics a={data.analytics} />
          ) : (
            <Profile data={data} update={load} />
          )}
        </section>
        <footer>
          PlacementHub · Academic portfolio project · Public demo
        </footer>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
