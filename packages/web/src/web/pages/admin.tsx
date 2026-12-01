import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  CircleHelp,
  Cog,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  PencilRuler,
  Plus,
  ShieldCheck,
  Shirt,
  Truck,
  Users,
} from "lucide-react";
import { authClient } from "../lib/auth";
import { client, orpc } from "../lib/api";
import { useAdmin, type Studio } from "../queries/store";
import { Empty, message } from "../components/studio/shared";
import { CollectionEditor, ProductEditor } from "../components/studio/editor";
import { Insights, Metrics } from "../components/studio/insights";
import { Customers, Inventory, Orders, Settings } from "../components/studio/operations";
import { Logo, Mark } from "./store";
import { cash } from "../lib/store";
const sections = [
  ["overview", "Overview", LayoutDashboard],
  ["products", "Products", Shirt],
  ["design", "Design Studio", PencilRuler],
  ["collections", "Collections", Layers],
  ["orders", "Orders", Truck],
  ["inventory", "Inventory", Package],
  ["customers", "Customers", Users],
  ["analytics", "Analytics", ChartNoAxesCombined],
  ["marketing", "Marketing", Megaphone],
  ["settings", "Settings", Cog],
] as const;
const owner = "tinashechigwende10@gmail.com";
export default function Admin() {
  const [err, E] = useState("");
  const [busy, B] = useState(false);
  const s = authClient.useSession();
  const qc = useQueryClient();
  const allowed = s.data?.user.email.toLowerCase() === owner && s.data?.user.emailVerified;
  const query = useAdmin(!!allowed);
  const { tab } = useParams<{ tab: string }>();
  const selected = sections.find((x) => x[0] === tab) ?? sections[0];
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: orpc.admin.data.key() });
    void qc.invalidateQueries({ queryKey: orpc.catalog.storefront.key() });
  };
  useEffect(() => {
    document.title = "Studio Administration | SPECTRAX STUDIOS";
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex,nofollow";
    document.head.append(robots);
    return () => robots.remove();
  }, []);
  async function signOut() {
    await authClient.signOut();
    qc.removeQueries({ queryKey: orpc.admin.key() });
    qc.removeQueries({ queryKey: orpc.traffic.report.key() });
  }
  if (!allowed)
    return (
      <main className="studio-login">
        <div className="login-inner">
          <Logo />
          <div className="login-card">
            <ShieldCheck size={24} />
            <div className="eyebrow">
              <i /> PRIVATE WORKSPACE
            </div>
            <h1>STUDIO ACCESS.</h1>
            <p>Sign in with the authorized owner Google account to manage the storefront.</p>
            {s.isPending ? (
              <output>Checking session…</output>
            ) : s.data ? (
              <>
                <p className="studio-error">This Google account doesn’t have access.</p>
                <button className="btn outline" onClick={() => void signOut()}>
                  SIGN OUT
                </button>
              </>
            ) : (
              <button
                className="btn violet"
                disabled={busy}
                onClick={async () => {
                  B(true);
                  E("");
                  try {
                    const result = await authClient.managedAuth.signIn({ provider: "google" });
                    if (result.error && result.error.code !== "POPUP_CLOSED")
                      E(result.error.message ?? "Google sign-in failed.");
                  } catch (e) {
                    E(message(e));
                  } finally {
                    B(false);
                  }
                }}
              >
                <span className="google-icon" aria-hidden="true">
                  G
                </span>
                {busy ? "CONNECTING…" : "CONTINUE WITH GOOGLE"} <ArrowUpRight size={16} />
              </button>
            )}
            {err && (
              <p className="studio-error" role="alert">
                {err}
              </p>
            )}
            <Link className="text-link" to="/">
              BACK TO STOREFRONT
            </Link>
          </div>
        </div>
        <Mark className="login-bg" />
      </main>
    );
  return (
    <div className="studio-shell">
      <aside className="studio-nav">
        <Logo />
        <nav aria-label="Studio navigation">
          {sections.map(([id, label, Icon]) => (
            <Link
              to={id === "overview" ? "/admin" : `/admin/${id}`}
              key={id}
              aria-current={selected[0] === id ? "page" : undefined}
            >
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="studio-footer">
          <Link to="/">
            <Globe size={16} /> View storefront
          </Link>
          <button onClick={() => void signOut()}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <main className="studio-main">
        <header className="studio-top">
          <div className="eyebrow">
            <i /> OWNER WORKSPACE / {selected[1]}
          </div>
          <h1>{selected[1]}</h1>
          {selected[0] === "overview" && (
            <p>Manage what goes live and see how visitors use the storefront.</p>
          )}
        </header>
        {query.isLoading ? (
          <Empty>Loading studio data…</Empty>
        ) : query.isError ? (
          <Empty>
            Studio data could not load.{" "}
            <button className="text-link" onClick={() => void query.refetch()}>
              RETRY
            </button>
          </Empty>
        ) : (
          query.data && (
            <StudioTab key={selected[0]} tab={selected[0]} data={query.data} done={refresh} />
          )
        )}
      </main>
    </div>
  );
}
function StudioTab({
  tab,
  data,
  done,
}: {
  tab: (typeof sections)[number][0];
  data: Studio;
  done: () => void;
}) {
  const [, go] = useLocation();
  if (tab === "overview")
    return (
      <>
        <div className="studio-panel studio-row">
          <div>
            <h2>Catalog and publishing</h2>
            <p className="muted">
              Publish a piece, manage its photos and keep availability current.
            </p>
          </div>
          <Link to="/admin/design" className="btn violet">
            <Plus size={16} /> NEW PRODUCT
          </Link>
        </div>
        <Metrics
          values={[
            ["Published pieces", data.items.filter((x) => x.status === "published").length],
            ["Drafts", data.items.filter((x) => x.status === "draft").length],
            [
              "Low-stock variants",
              data.items.flatMap((x) => x.variants).filter((v) => v.stock <= data.site.lowStock)
                .length,
            ],
            ["Subscribers", data.list.length],
          ]}
        />
        {!data.site.phone &&
          !data.site.whatsapp &&
          !data.site.instagram &&
          !data.site.email &&
          !data.site.tiktok &&
          !data.site.facebook && (
            <div className="studio-panel studio-row">
              <div>
                <h3>Add a customer contact channel</h3>
                <p className="muted">
                  Customers can’t reach you until you publish a phone number or social link.
                </p>
              </div>
              <Link to="/admin/settings" className="btn outline">
                <CircleHelp size={17} /> OPEN SETTINGS
              </Link>
            </div>
          )}
        <Insights compact data={data} />
      </>
    );
  if (tab === "design")
    return (
      <ProductEditor
        data={data}
        done={() => {
          done();
          go("/admin/products");
        }}
      />
    );
  if (tab === "products") return <Products data={data} done={done} />;
  if (tab === "collections") return <Groups data={data} done={done} />;
  if (tab === "analytics") return <Insights data={data} />;
  if (tab === "inventory") return <Inventory data={data} done={done} />;
  if (tab === "orders") return <Orders data={data} done={done} />;
  if (tab === "customers") return <Customers data={data} />;
  return <Settings data={data} marketing={tab === "marketing"} done={done} />;
}
function Products({ data, done }: { data: Studio; done: () => void }) {
  const [editing, edit] = useState<Studio["items"][number] | null>(null);
  const [filter, F] = useState("");
  const [q, Q] = useState("");
  const [err, E] = useState("");
  const [busy, B] = useState(false);
  const items = data.items.filter(
    (p) =>
      (!filter || p.status === filter) &&
      `${p.name} ${p.category} ${p.tags}`.toLowerCase().includes(q.toLowerCase()),
  );
  if (editing)
    return (
      <>
        <button className="text-link" onClick={() => edit(null)}>
          BACK TO PRODUCTS
        </button>
        <ProductEditor
          item={editing}
          data={data}
          done={() => {
            done();
            edit(null);
          }}
        />
      </>
    );
  return (
    <div className="studio-panel">
      <div className="studio-row">
        <h2>Your catalog</h2>
        <Link to="/admin/design" className="btn violet">
          <Plus size={16} /> NEW PRODUCT
        </Link>
      </div>
      <div className="shop-tools">
        <input
          value={q}
          onChange={(e) => Q(e.target.value)}
          placeholder="Search products"
          aria-label="Search products"
        />
        <select
          value={filter}
          onChange={(e) => F(e.target.value)}
          aria-label="Filter product status"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      {err && <p className="studio-error">{err}</p>}
      {items.length ? (
        <div className="studio-table">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Status</th>
                <th>Price</th>
                <th>Units</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.name}
                    <br />
                    <small>{p.category}</small>
                  </td>
                  <td>
                    <span className={"studio-status " + p.status}>{p.status}</span>
                  </td>
                  <td>{cash(p.sale ?? p.price, data.site.currency)}</td>
                  <td>{p.variants.reduce((t, v) => t + v.stock, 0)}</td>
                  <td className="table-actions">
                    <button className="text-link" onClick={() => edit(p)}>
                      EDIT
                    </button>
                    <button
                      className="text-link"
                      disabled={busy}
                      onClick={async () => {
                        if (!confirm(`Permanently delete ${p.name}?`)) return;
                        B(true);
                        try {
                          await client.admin.deleteProduct({ id: p.id });
                          done();
                        } catch (e) {
                          E(message(e));
                        } finally {
                          B(false);
                        }
                      }}
                    >
                      DELETE
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No matching products. Use New Product to upload your first piece.</Empty>
      )}
    </div>
  );
}
function Groups({ data, done }: { data: Studio; done: () => void }) {
  const [e, S] = useState<Studio["groups"][number] | "new" | null>(null);
  const [err, E] = useState("");
  if (e)
    return (
      <>
        <button className="text-link" onClick={() => S(null)}>
          BACK TO COLLECTIONS
        </button>
        <CollectionEditor
          item={e === "new" ? undefined : e}
          done={() => {
            done();
            S(null);
          }}
        />
      </>
    );
  return (
    <div className="studio-panel">
      <div className="studio-row">
        <h2>Collection archive</h2>
        <button className="btn violet" onClick={() => S("new")}>
          <Plus size={16} /> NEW COLLECTION
        </button>
      </div>
      {err && <p className="studio-error">{err}</p>}
      {data.groups.length ? (
        <div className="studio-table">
          <table>
            <thead>
              <tr>
                <th>Collection</th>
                <th>Visibility</th>
                <th>Products</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.groups.map((g) => (
                <tr key={g.id}>
                  <td>{g.name}</td>
                  <td>{g.published ? "Published" : "Draft"}</td>
                  <td>{data.items.filter((p) => p.collection === g.id).length}</td>
                  <td className="table-actions">
                    <button className="text-link" onClick={() => S(g)}>
                      EDIT
                    </button>
                    <button
                      className="text-link"
                      onClick={async () => {
                        if (confirm(`Delete ${g.name}? Products will remain in the catalog.`))
                          try {
                            await client.admin.deleteCollection({ id: g.id });
                            done();
                          } catch (e) {
                            E(message(e));
                          }
                      }}
                    >
                      DELETE
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No studio collections yet. Create one and assign products in Design Studio.</Empty>
      )}
    </div>
  );
}
