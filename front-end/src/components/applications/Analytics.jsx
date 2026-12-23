import { useState, useCallback, useEffect, useRef } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  FiRefreshCw,
  FiBarChart2,
  FiUsers,
  FiActivity,
} from "react-icons/fi";

import "./analytics.css";

const percent = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "—");
const date = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
const duration = (ms) =>
  ms == null
    ? "—"
    : ms < 60000
      ? Math.round(ms / 1000) + " sec"
      : Math.round(ms / 60000) + " min";
const tabs = {
  Overview: FiBarChart2,
  Audience: FiUsers,
  Performance: FiActivity,
};

function Ranking({ title, rows, total, note }) {
  const [expanded, set] = useState(false);
  return (
    <article>
      <div className="wa-row">
        <h2>{title}</h2>
        {rows.length > 5 && (
          <button onClick={() => set(!expanded)} aria-expanded={expanded}>
            {expanded ? "Show less" : "View all (" + rows.length + ")"}
          </button>
        )}
      </div>
      {note && <small>{note}</small>}
      {!rows.length && <p>No groups with five or more responses.</p>}
      {rows.slice(0, expanded ? undefined : 5).map(({ name, count }) => (
        <div className="wa-rank" key={name}>
          <div className="wa-row">
            <span>{name}</span>
            <b>
              {count} <small>{percent(count, total)}</small>
            </b>
          </div>
          <div>
            <div style={{ width: percent(count, total) }} />
          </div>
        </div>
      ))}
    </article>
  );
}

function Trend({ timeline }) {
  const [daily, set] = useState(true);
  let sum = 0;
  const data = timeline.map(({ date: d, count }) => ({
    day: date(d),
    Daily: count,
    Total: (sum += count),
  }));
  return (
    <article className="wa-wide">
      <div className="wa-row">
        <h2>Submissions over time</h2>
        <div className="wa-switch">
          {["Daily", "Total"].map((label, i) => (
            <button
              key={label}
              aria-pressed={daily === !i}
              onClick={() => set(!i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <small>
        {data.length
          ? data[0].day + " – " + data.at(-1).day + " · Eastern time"
          : "No submissions yet"}
      </small>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart
          data={data}
          margin={{ top: 24, right: 16, bottom: 0, left: -22 }}
        >
          <defs>
            <linearGradient id="wa-fill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#74ae81" stopOpacity=".52" />
              <stop offset="100%" stopColor="#74ae81" stopOpacity=".03" />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="#dfe6db"
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="day"
            minTickGap={24}
            tickMargin={10}
            axisLine={false}
            tickLine={false}
          />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12 }} />
          <Area
            type="monotone"
            dataKey={daily ? "Daily" : "Total"}
            stroke="#337554"
            strokeWidth={3}
            fill="url(#wa-fill)"
            dot={data.length === 1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </article>
  );
}

function Responses({ data: d }) {
  const total = d.cohorts.accepted.total;
  const slices = [
    { name: "Confirmed", value: d.cohorts.confirmed.total, color: "#3f785a" },
    { name: "Declined", value: d.declined, color: "#e99579" },
    { name: "Awaiting reply", value: d.pending, color: "#edcf7e" },
  ];
  return (
    <article>
      <h2>RSVP responses</h2>
      <div className="wa-ring">
        {total > 0 && (
          <PieChart width={170} height={170}>
            <Pie
              data={slices}
              dataKey="value"
              innerRadius={60}
              outerRadius={79}
              startAngle={90}
              endAngle={-270}
              paddingAngle={2}
              isAnimationActive={false}
            >
              {slices.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
          </PieChart>
        )}
        <div>
          <strong>{percent(total - d.pending, total)}</strong>
          <small>responded</small>
        </div>
      </div>
      {slices.map((s) => (
        <div className="wa-row wa-key" key={s.name}>
          <span>
            <i style={{ background: s.color }} />
            {s.name}
          </span>
          <b>
            {s.value} <small>{percent(s.value, total)}</small>
          </b>
        </div>
      ))}
    </article>
  );
}

function Metrics({ title, rows, note }) {
  return (
    <article>
      <h2>{title}</h2>
      <small>{note}</small>
      {Object.entries(rows).map(([label, value]) => (
        <div className="wa-row wa-stat" key={label}>
          {label}
          <strong>{value}</strong>
        </div>
      ))}
    </article>
  );
}

function Content({ data: d, tab }) {
  const [group, set] = useState("submitted");
  const c = d.cohorts[group],
    s = d.cohorts.submitted,
    a = d.cohorts.accepted.total,
    y = d.cohorts.confirmed.total;
  const p = d.performance;
  if (tab === "Performance")
    return (
      <div className="wa-grid">
        <Metrics
          title="Portal requests"
          note="This server since startup, up to the last hour and 10,000 requests"
          rows={{
            Requests: p.requests,
            "Peak per minute": p.peak,
            "Median latency": p.requests ? p.p50 + " ms" : "—",
            "95th percentile": p.requests ? p.p95 + " ms" : "—",
            "Server errors (5xx)": p.errors,
            "Error rate": p.requests
              ? ((100 * p.errors) / p.requests).toFixed(2) + "%"
              : "—",
          }}
        />
        <Metrics
          title="Email jobs"
          note="All jobs created in the past 24 hours, across seasons"
          rows={{
            "Marked sent": d.mail.sent,
            Failed: d.mail.failed,
            "Delivery uncertain": d.mail.uncertain,
            "Due to sent · p95": duration(d.mail.delay),
          }}
        />
        <Metrics
          title="Application completion"
          note="Time from draft creation to submission includes breaks"
          rows={{
            Started: d.started,
            Submitted: s.total,
            "Completion rate": percent(s.total, d.started),
            "Median elapsed": duration(d.elapsed),
          }}
        />
      </div>
    );
  if (tab === "Audience")
    return (
      <>
        <div className="wa-row wa-filter">
          <label>
            Show answers from{" "}
            <select value={group} onChange={(e) => set(e.target.value)}>
              {Object.entries(d.cohorts).map(([k, v]) => (
                <option key={k} value={k}>
                  {k[0].toUpperCase() + k.slice(1)} ({v.total})
                </option>
              ))}
            </select>
          </label>
          <small>
            Groups under 5 are hidden. Percentages use the full selected group.
          </small>
        </div>
        <div className="wa-grid">
          {Object.entries({
            school: "Schools",
            affiliation: "UF representation",
            city: "Cities",
            country: "Countries",
            genderIdentity: "Gender identity",
            raceEthnicity: "Race and ethnicity",
            collegeYear: "College year",
            major: "Majors",
            hackathonCount: "Previous hackathons",
            codingExperience: "Coding experience",
            independentProject: "Independent projects",
            referralSource: "How they found us",
            topics: "Workshop and social ideas",
          }).map(([key, title]) => (
            <Ranking
              key={key}
              title={title}
              rows={c[key]}
              total={c.total}
              note={
                key === "topics"
                  ? "Keyword matches in suggestions. Topics can overlap."
                  : key === "raceEthnicity"
                    ? "Multiple selections allowed. Totals may exceed 100%."
                    : null
              }
            />
          ))}
        </div>
      </>
    );
  return (
    <>
      <div className="wa-cards">
        {[
          ["Started", d.started, d.started - s.total + " drafts"],
          [
            "Submitted",
            s.total,
            percent(s.total, d.started) + " of starts",
          ],
          ["Accepted", a, percent(a, s.total) + " of submissions"],
          ["Confirmed", y, percent(y, a) + " of accepted"],
        ].map(([title, n, sub]) => (
          <div key={title}>
            <b>{title}</b>
            <strong>{n.toLocaleString()}</strong>
            <small>{sub}</small>
          </div>
        ))}
      </div>
      <div className="wa-grid">
        <Trend timeline={d.timeline} />
        <Responses data={d} />
        <Ranking
          title="Top schools"
          rows={s.school}
          total={s.total}
          note="Submitted applications"
        />
        <Metrics
          title="Review decisions"
          note="Submitted applications"
          rows={{
            Accepted: a,
            Waitlisted: d.waitlisted,
            Rejected: d.rejected,
            "Awaiting decision": s.total - a - d.waitlisted - d.rejected,
          }}
        />
        <Ranking
          title="Meal preferences"
          rows={d.meals}
          total={y}
          note="Confirmed RSVPs · Multiple meals allowed"
        />
      </div>
      <p>
        Confirmations reflect RSVPs. Attendance is unverified. Groups under 5
        are hidden in breakdowns.
      </p>
    </>
  );
}

function Dashboard({ load, demo, active }) {
  const [tab, setTab] = useState("Overview"),
    [data, set] = useState(null),
    [error, fail] = useState(false),
    [busy, spin] = useState(false),
    [updated, stamp] = useState(null);
  const current = useRef(null);
  const refresh = useCallback(async () => {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    spin(true);
    try {
      const result = await load(controller.signal);
      if (!controller.signal.aborted) {
        set(result);
        stamp(new Date());
        fail(false);
      }
    } catch {
      if (!controller.signal.aborted) fail(true);
    } finally {
      if (current.current === controller) {
        current.current = null;
        spin(false);
      }
    }
  }, [load]);
  useEffect(() => {
    if (!active) return;
    refresh();
    const tick = () => {
      if (!document.hidden) refresh();
    };
    const timer = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      current.current?.abort();
      current.current = null;
    };
  }, [refresh, active]);
  return (
    <div className="wa">
      <header>
        <div>
          <nav aria-label="Analytics">
            {Object.entries(tabs).map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={tab === name}
                onClick={() => setTab(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          {demo && <b className="wa-seed">Sample data</b>}
        </div>
      </header>
      <div className="wa-body">
        <div className="wa-row wa-title">
          <h1>
            {tab === "Overview" ? "Application overview" : tab}{" "}
            <span>{data?.season}</span>
          </h1>
          <button
            onClick={refresh}
            disabled={busy}
            title="Refresh now · Automatically updates every 30 seconds"
          >
            <FiRefreshCw />
            {busy
              ? "Refreshing…"
              : updated
                ? "Updated " + updated.toLocaleTimeString()
                : "Refresh"}
          </button>
        </div>
        {error && (
          <p role="alert">
            Refresh failed. {data ? "Showing the last successful update. " : ""}
            Try refreshing again.
          </p>
        )}
        {data && <Content tab={tab} data={data} />}
      </div>
    </div>
  );
}
export default function Analytics({ api, demo, active }) {
  const load = useCallback(
    async (signal) =>
      (
        await api.get("/applications/admin/analytics", {
          signal,
          timeout: 15000,
        })
      ).data,
    [api],
  );
  return <Dashboard load={load} demo={demo} active={active} />;
}
