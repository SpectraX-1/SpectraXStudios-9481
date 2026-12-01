import { useState } from "react";
import { useTraffic, type Studio } from "../../queries/store";
import { cash } from "../../lib/store";
import { Empty, Field } from "./shared";
const day = 86400000;
const date = (time: number) => new Date(time).toISOString().slice(0, 10);
const at = (d: string) => Date.parse(d + "T00:00:00Z");
export function Metrics({ values }: { values: [string, string | number][] }) {
  return (
    <div className="metrics">
      {values.map(([label, val]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{val}</strong>
        </div>
      ))}
    </div>
  );
}
function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="studio-panel breakdown">
      <h3>{title}</h3>
      {rows.length ? (
        rows.map(([key, n]) => (
          <div key={key}>
            <span>{key}</span>
            <b>{n}</b>
          </div>
        ))
      ) : (
        <p className="muted">No data in this period.</p>
      )}
    </div>
  );
}
export function Insights({ data, compact = false }: { data: Studio; compact?: boolean }) {
  const [preset, P] = useState("7");
  const [from, F] = useState(date(Date.now() - 6 * day));
  const [to, T] = useState(date(Date.now()));
  const [interval, I] = useState<"day" | "week" | "month">("day");
  const [metric, M] = useState<"views" | "contacts" | "sales">("views");
  const [point, Q] = useState("");
  const [active, A] = useState({
    from: at(from),
    to: at(to) + day - 1,
    interval: "day" as "day" | "week" | "month",
  });
  const [datesError, E] = useState("");
  const q = useTraffic(active);
  const r = q.data;
  const delivered = data.orders.filter(
    (o) => o.status === "Delivered" && o.created >= active.from && o.created <= active.to,
  );
  const total = delivered.reduce((s, o) => s + o.total, 0);
  const orders = data.orders.filter((o) => o.created >= active.from && o.created <= active.to);
  const group = (n: number) => {
    const d = new Date(n);
    if (active.interval === "week") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    if (active.interval === "month") d.setUTCDate(1);
    return date(+d);
  };
  const saleMap = delivered.reduce<Record<string, number>>((m, o) => {
    const key = group(o.created);
    m[key] = (m[key] ?? 0) + o.total;
    return m;
  }, {});
  const best = Object.entries(
    delivered.reduce<Record<string, number>>((m, o) => {
      m[o.item] = (m[o.item] ?? 0) + o.quantity;
      return m;
    }, Object.create(null)),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  function update(a: string, b: string, c: typeof interval) {
    if (!a || !b || at(b) < at(a) || at(b) - at(a) > 366 * day) {
      E("Choose a valid date range of up to one year.");
      return;
    }
    E("");
    Q("");
    A({ from: at(a), to: at(b) + day - 1, interval: c });
  }
  return (
    <>
      <div className="studio-panel analytics-tools">
        <div className="studio-row">
          <div>
            <h2>{compact ? "Activity overview" : "Traffic and sales"}</h2>
            <p className="muted">UTC reporting. Contact clicks are not purchases.</p>
          </div>
          <div className="date-buttons">
            {[
              ["1", "Today"],
              ["7", "7 days"],
              ["30", "30 days"],
              ["90", "90 days"],
              ["custom", "Custom"],
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={preset === value}
                onClick={() => {
                  P(value);
                  if (value !== "custom") {
                    const b = date(Date.now());
                    const a = date(Date.now() - (Number(value) - 1) * day);
                    const it = Number(value) > 30 ? "week" : "day";
                    F(a);
                    T(b);
                    I(it);
                    update(a, b, it);
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="analytics-filter">
          {preset === "custom" && (
            <>
              <Field label="From">
                <input
                  aria-label="From date"
                  type="date"
                  value={from}
                  onChange={(e) => F(e.target.value)}
                />
              </Field>
              <Field label="To">
                <input
                  aria-label="To date"
                  type="date"
                  value={to}
                  onChange={(e) => T(e.target.value)}
                />
              </Field>
              <button className="btn outline" onClick={() => update(from, to, interval)}>
                APPLY
              </button>
            </>
          )}
          <Field label="Group by">
            <select
              value={interval}
              onChange={(e) => {
                const i = e.target.value as typeof interval;
                I(i);
                update(from, to, i);
              }}
            >
              <option value="day">Daily</option>
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </select>
          </Field>
        </div>
        {datesError && <p className="studio-error">{datesError}</p>}
      </div>
      {q.isLoading ? (
        <Empty>Loading analytics…</Empty>
      ) : q.isError ? (
        <Empty>Could not load analytics for this period.</Empty>
      ) : (
        r && (
          <>
            <Metrics
              values={[
                ["Unique visitors", r.visitors],
                ["Total visits / sessions", r.sessions],
                ["Page views", r.views],
                ["Active now · last 5 min", r.current],
                ["Contact clicks", r.contacts],
                ["Inquiry conversion", `${r.conversion}%`],
                ["Avg. session duration", `${r.duration}s`],
                ["Engagement / bounce", `${r.engagement}% / ${r.bounce}%`],
                ["Orders logged", orders.length],
                ["Delivered sales value", cash(total, data.site.currency)],
              ]}
            />
            <div className="studio-panel">
              <div className="studio-row">
                <h2>Performance over time</h2>
                <select
                  aria-label="Chart metric"
                  value={metric}
                  onChange={(e) => {
                    M(e.target.value as typeof metric);
                    Q("");
                  }}
                >
                  <option value="views">Page views</option>
                  <option value="contacts">Contact clicks</option>
                  <option value="sales">Delivered sales</option>
                </select>
              </div>
              <div className="chart" aria-label="Interactive timeline">
                {r.series.map((p) => {
                  const m = metric === "sales" ? (saleMap[p.date] ?? 0) : p[metric];
                  const max = Math.max(
                    1,
                    ...r.series.map((x) =>
                      metric === "sales" ? (saleMap[x.date] ?? 0) : x[metric],
                    ),
                  );
                  const value = metric === "sales" ? cash(m, data.site.currency) : String(m);
                  return (
                    <button
                      key={p.date}
                      style={
                        { "--height": `${Math.max(2, (m / max) * 100)}%` } as React.CSSProperties
                      }
                      title={`${p.date}: ${value}`}
                      aria-label={`${p.date}: ${value}`}
                      onFocus={() => Q(`${p.date} · ${value}`)}
                      onMouseEnter={() => Q(`${p.date} · ${value}`)}
                      onClick={() => Q(`${p.date} · ${value}`)}
                    >
                      <span />
                    </button>
                  );
                })}
              </div>
              <div className="chart-label">
                <span>{r.series[0]?.date}</span>
                <span>
                  {point ||
                    (!r.views && !r.contacts && !total
                      ? "No activity in this period"
                      : "Select a bar for details")}
                </span>
                <span>{r.series.at(-1)?.date}</span>
              </div>
            </div>
            {!compact && (
              <div className="breakdown-grid">
                <Breakdown title="Most visited pages" rows={r.pages} />
                <Breakdown title="Most viewed products" rows={r.products} />
                <Breakdown title="Most inquired-about products" rows={r.contactProducts} />
                <Breakdown title="Traffic sources" rows={r.sources} />
                <Breakdown title="Devices" rows={r.devices} />
                <Breakdown title="Countries / regions" rows={r.countries} />
                <Breakdown title="Best sellers by units delivered" rows={best} />
              </div>
            )}
          </>
        )
      )}
    </>
  );
}
