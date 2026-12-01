import { useState } from "react";
import { Plus, Trash2, Save } from "lucide-react";
import { client } from "../../lib/api";
import { cash } from "../../lib/store";
import type { Studio } from "../../queries/store";
import { Field, Empty, message } from "./shared";
export function Settings({
  data,
  marketing,
  done,
}: {
  data: Studio;
  marketing?: boolean;
  done: () => void;
}) {
  const [s, S] = useState(data.site);
  const [busy, B] = useState(false);
  const [note, N] = useState("");
  const [error, E] = useState("");
  const text = (key: keyof typeof s, label: string, placeholder?: string) => (
    <Field label={label}>
      <input
        aria-label={label}
        placeholder={placeholder}
        value={String(s[key])}
        onChange={(e) => S({ ...s, [key]: e.target.value })}
      />
    </Field>
  );
  function toggle(key: "samples" | "analytics", label: string) {
    return (
      <label className="check-line">
        <input
          aria-label={label}
          type="checkbox"
          checked={s[key]}
          onChange={(e) => S({ ...s, [key]: e.target.checked })}
        />{" "}
        {label}
      </label>
    );
  }
  return (
    <>
      <form
        className="studio-panel studio-form"
        onSubmit={async (e) => {
          e.preventDefault();
          B(true);
          N("");
          E("");
          try {
            await client.admin.settings({
              ...s,
              currency: s.currency as Parameters<typeof client.admin.settings>[0]["currency"],
            });
            N("Saved and live.");
            done();
          } catch (e) {
            E(message(e));
          } finally {
            B(false);
          }
        }}
      >
        {marketing ? (
          <>
            <h2>Announcement and promotion</h2>
            <div className="form-grid">
              {text("banner", "Announcement banner", "Text appears above the main navigation")}
              {text("promoCode", "Discount code", "Optional")}
            </div>
            {text(
              "promoTerms",
              "Promotion terms",
              "Redeem by mentioning the code when contacting the studio",
            )}
            <p className="muted">
              Codes are displayed on the contact page. You honor them manually during the sale.
            </p>
          </>
        ) : (
          <>
            <h2>Public contact details</h2>
            <p className="muted">
              Add only channels you want customers to see. Use international numbers beginning with
              +.
            </p>
            <div className="form-grid">
              {text("phone", "Phone", "+263…")}
              {text("whatsapp", "WhatsApp number", "+263…")}
              {text("instagram", "Instagram link", "https://instagram.com/…")}
              {text("tiktok", "TikTok link", "https://www.tiktok.com/@…")}
              {text("facebook", "Facebook link", "https://facebook.com/…")}
              {text("email", "Public email address", "studio@example.com")}
            </div>
            <h2>Storefront and SEO</h2>
            <div className="form-grid">
              {text("seoTitle", "SEO title")}
              {text("seoDescription", "SEO description")}
              <Field label="Display currency">
                <select value={s.currency} onChange={(e) => S({ ...s, currency: e.target.value })}>
                  {["USD", "ZAR", "EUR", "GBP"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Low-stock threshold">
                <input
                  aria-label="Low-stock threshold"
                  type="number"
                  min="1"
                  max="999"
                  value={s.lowStock}
                  onChange={(e) => S({ ...s, lowStock: Number(e.target.value) })}
                />
              </Field>
            </div>
            <p className="muted">
              Currency is a display setting; switching it does not convert existing prices or order
              totals.
            </p>
            {toggle("samples", "Show editorial sample products and collections")}
            {toggle("analytics", "Collect first-party storefront analytics")}
          </>
        )}
        {error && (
          <p className="studio-error" role="alert">
            {error}
          </p>
        )}
        {note && <output className="studio-note">{note}</output>}
        <button className="btn violet" disabled={busy}>
          <Save size={16} />
          {busy ? "SAVING…" : "SAVE SETTINGS"}
        </button>
      </form>
      {marketing && (
        <div className="studio-panel">
          <div className="studio-row">
            <h2>Newsletter subscribers · {data.list.length}</h2>
            {data.list.length > 0 && (
              <button
                className="btn outline"
                onClick={() => {
                  const blob = new Blob(
                    [
                      "email,subscribed_at\n",
                      ...data.list.map(
                        (x) =>
                          `"${(/^[=+\-@]/.test(x.email) ? "'" : "") + x.email.replaceAll('"', '""')}",${new Date(x.created).toISOString()}\n`,
                      ),
                    ],
                    { type: "text/csv" },
                  );
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = "spectrax-subscribers.csv";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                }}
              >
                EXPORT CSV
              </button>
            )}
          </div>
          {data.list.length ? (
            <div className="studio-table">
              <table>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.list.map((x) => (
                    <tr key={x.email}>
                      <td>{x.email}</td>
                      <td>{new Date(x.created).toLocaleDateString()}</td>
                      <td>
                        <button
                          className="icon"
                          aria-label={`Remove ${x.email}`}
                          onClick={async () => {
                            if (confirm("Remove this subscriber?"))
                              try {
                                await client.admin.removeSubscriber({ email: x.email });
                                done();
                              } catch (e) {
                                E(message(e));
                              }
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No subscribers yet.</Empty>
          )}
        </div>
      )}
    </>
  );
}
function InventoryRow({
  item,
  low,
  done,
}: {
  item: Studio["items"][number];
  low: number;
  done: () => void;
}) {
  const [v, V] = useState(item.variants);
  const [busy, B] = useState(false);
  const [note, N] = useState("");
  return (
    <div className="studio-panel">
      <div className="studio-row">
        <h3>{item.name}</h3>
        <button
          className="btn outline"
          disabled={busy || JSON.stringify(v) === JSON.stringify(item.variants)}
          onClick={async () => {
            B(true);
            N("");
            try {
              await client.admin.stock({ id: item.id, variants: v });
              N("Stock updated.");
              done();
            } catch (e) {
              N(message(e));
            } finally {
              B(false);
            }
          }}
        >
          {busy ? "SAVING…" : "SAVE STOCK"}
        </button>
      </div>
      <div className="inventory-grid">
        {v.map((x, i) => (
          <Field
            label={`${x.size} / ${x.color}${x.stock === 0 ? " · OUT" : x.stock <= low ? " · LOW" : ""}`}
            key={i}
          >
            <input
              aria-label={`${x.size} / ${x.color} stock`}
              type="number"
              min="0"
              step="1"
              value={x.stock}
              onChange={(e) =>
                V(v.map((a, j) => (j === i ? { ...a, stock: Number(e.target.value) } : a)))
              }
            />
          </Field>
        ))}
      </div>
      {note && <output className="studio-note">{note}</output>}
    </div>
  );
}
export function Inventory({ data, done }: { data: Studio; done: () => void }) {
  const [low, L] = useState(false);
  const items = data.items.filter(
    (m) => m.variants.length && (!low || m.variants.some((v) => v.stock <= data.site.lowStock)),
  );
  return (
    <>
      <div className="studio-panel studio-row">
        <div>
          <h2>Stock by size and color</h2>
          <p className="muted">Adjust stock after a sale arranged off-site.</p>
        </div>
        <label className="check-line">
          <input
            aria-label="Low stock only"
            type="checkbox"
            checked={low}
            onChange={(e) => L(e.target.checked)}
          />{" "}
          Low stock only
        </label>
      </div>
      {items.length ? (
        items.map((x) => <InventoryRow key={x.id} item={x} low={data.site.lowStock} done={done} />)
      ) : (
        <Empty>No matching tracked variants. Add variants in Design Studio.</Empty>
      )}
    </>
  );
}
const states = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"] as const;
type Order = Studio["orders"][number];
function OrderEditor({
  order,
  done,
  cancel,
  currency,
}: {
  order?: Order;
  done: () => void;
  cancel: () => void;
  currency: string;
}) {
  const [s, S] = useState({
    customer: order?.customer ?? "",
    contact: order?.contact ?? "",
    delivery: order?.delivery ?? "",
    item: order?.item ?? "",
    quantity: order?.quantity ?? 1,
    total: order?.total ?? 0,
    status: (order?.status ?? "Pending") as (typeof states)[number],
  });
  const [busy, B] = useState(false);
  const [error, E] = useState("");
  return (
    <form
      className="studio-panel studio-form"
      onSubmit={async (e) => {
        e.preventDefault();
        B(true);
        E("");
        try {
          await client.admin.order({ id: order?.id, ...s });
          done();
        } catch (e) {
          E(message(e));
        } finally {
          B(false);
        }
      }}
    >
      <h2>{order ? "Edit recorded order" : "Record an offline order"}</h2>
      <p className="muted">
        This is an internal record. Nothing is charged, sent, or deducted from stock automatically.
      </p>
      <div className="form-grid">
        <Field label="Customer name">
          <input
            aria-label="Customer name"
            required
            value={s.customer}
            onChange={(e) => S({ ...s, customer: e.target.value })}
          />
        </Field>
        <Field label="Customer contact">
          <input
            aria-label="Customer contact"
            value={s.contact}
            onChange={(e) => S({ ...s, contact: e.target.value })}
          />
        </Field>
        <Field label="Product, size and color">
          <input
            aria-label="Product, size and color"
            required
            value={s.item}
            onChange={(e) => S({ ...s, item: e.target.value })}
          />
        </Field>
        <Field label="Quantity">
          <input
            aria-label="Quantity"
            type="number"
            min="1"
            step="1"
            value={s.quantity}
            onChange={(e) => S({ ...s, quantity: Number(e.target.value) })}
          />
        </Field>
        <Field label={`Total (${currency})`}>
          <input
            aria-label="Order total"
            type="number"
            min="0"
            step=".01"
            defaultValue={s.total / 100}
            onChange={(e) => S({ ...s, total: Math.round(Number(e.target.value) * 100) })}
            required
          />
        </Field>
        <Field label="Order status">
          <select
            value={s.status}
            onChange={(e) => S({ ...s, status: e.target.value as (typeof states)[number] })}
          >
            {states.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Delivery details">
        <textarea
          aria-label="Delivery details"
          rows={3}
          value={s.delivery}
          onChange={(e) => S({ ...s, delivery: e.target.value })}
        />
      </Field>
      {error && (
        <p className="studio-error" role="alert">
          {error}
        </p>
      )}
      <div className="studio-actions">
        <button className="btn violet" disabled={busy}>
          {busy ? "SAVING…" : "SAVE ORDER"}
        </button>
        <button className="btn outline" type="button" onClick={cancel}>
          CANCEL
        </button>
      </div>
    </form>
  );
}
export function Orders({ data, done }: { data: Studio; done: () => void }) {
  const [edit, E] = useState<Order | "new" | null>(null);
  const [q, Q] = useState("");
  const [filter, F] = useState("");
  if (edit)
    return (
      <OrderEditor
        order={edit === "new" ? undefined : edit}
        currency={data.site.currency}
        cancel={() => E(null)}
        done={() => {
          done();
          E(null);
        }}
      />
    );
  const list = data.orders.filter(
    (o) =>
      (!filter || filter === o.status) &&
      `${o.id} ${o.customer} ${o.contact} ${o.item}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="studio-panel">
      <div className="studio-row">
        <div>
          <h2>Offline orders</h2>
          <p className="muted">Only orders you record here. The storefront has no checkout.</p>
        </div>
        <button className="btn violet" onClick={() => E("new")}>
          <Plus size={17} /> RECORD ORDER
        </button>
      </div>
      <div className="shop-tools">
        <input
          placeholder="Search orders"
          aria-label="Search orders"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select aria-label="Order status" value={filter} onChange={(e) => F(e.target.value)}>
          <option value="">Any status</option>
          {states.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {list.length ? (
        <div className="studio-table">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Product</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id}>
                  <td>{o.customer}</td>
                  <td>
                    {o.item} × {o.quantity}
                  </td>
                  <td>{cash(o.total, data.site.currency)}</td>
                  <td>{o.status}</td>
                  <td>
                    <button className="text-link" onClick={() => E(o)}>
                      OPEN
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No orders match.</Empty>
      )}
    </div>
  );
}
export function Customers({ data }: { data: Studio }) {
  const people = [
    ...new Map(data.orders.map((o) => [(o.contact || o.customer).toLowerCase(), o])).values(),
  ];
  return (
    <div className="studio-panel">
      <h2>Customers from recorded orders</h2>
      {people.length ? (
        <div className="studio-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Delivery details</th>
              </tr>
            </thead>
            <tbody>
              {people.map((o) => (
                <tr key={o.id}>
                  <td>{o.customer}</td>
                  <td>{o.contact || "—"}</td>
                  <td>{o.delivery || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No offline customers recorded yet.</Empty>
      )}
    </div>
  );
}
