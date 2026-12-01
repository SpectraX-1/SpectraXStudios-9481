import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useSearch, useParams } from "wouter";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Search,
  Menu,
  X,
  Instagram,
  Phone,
  Facebook,
  Mail,
  MessageCircle,
  Share2,
  SlidersHorizontal,
  Globe2,
  Asterisk,
} from "lucide-react";
import { useStore, type Store, type Product } from "../queries/store";
import { mediaURL, cash, categories } from "../lib/store";
import { client } from "../lib/api";
import { track, useTrafficPage } from "../hooks/traffic";

export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 43 30" fill="currentColor" aria-hidden="true">
      <path d="M0 2h11l10.5 10L32 2h11L29 15l14 13H32L21.5 18 11 28H0l14-13z" />
      <path d="M16 1h11l-5.5 5zM16 29h11l-5.5-5z" opacity=".6" />
    </svg>
  );
}
export function Logo() {
  return (
    <Link to="/" className="brand" aria-label="Spectrax Studios home">
      <Mark />
      <span>
        SPECTRAX<small>STUDIOS</small>
      </span>
    </Link>
  );
}
const links = [
  ["SHOP", "/shop"],
  ["COLLECTIONS", "/collections"],
  ["ABOUT", "/about"],
];
function Header({ banner }: { banner?: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (search) searchInput.current?.focus();
  }, [search]);
  const [value, setValue] = useState("");
  const [path, go] = useLocation();
  useEffect(() => {
    setOpen(false);
    setSearch(false);
  }, [path]);
  return (
    <>
      <div className="announcement">
        <span /> {banner || "INDEPENDENT STREETWEAR  /  DESIGNED FOR THE NEXT ERA"} <span />
      </div>
      <header className="store-nav">
        <button
          type="button"
          className="icon nav-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            setSearch(false);
          }}
        >
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
        <Logo />
        <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">
          {links.map(([name, url]) => (
            <Link
              key={url}
              to={url}
              onClick={() => setOpen(false)}
              className={path.startsWith(url) ? "nav-current" : ""}
            >
              {name}
            </Link>
          ))}
          <Link className="mobile-contact" to="/contact">
            CONTACT
          </Link>
        </nav>
        <div className="nav-actions">
          <button
            className="icon"
            aria-label={search ? "Close search" : "Search"}
            aria-expanded={search}
            onClick={() => {
              setSearch(!search);
              setOpen(false);
            }}
          >
            {search ? <X size={20} /> : <Search size={20} />}
          </button>
          <Link to="/contact" className="nav-contact">
            CONTACT <ArrowUpRight size={14} />
          </Link>
        </div>
        {search && (
          <form
            className="search-pop"
            onSubmit={(e) => {
              e.preventDefault();
              go("/shop?q=" + encodeURIComponent(value.trim()));
              setSearch(false);
            }}
          >
            <input
              ref={searchInput}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Search products, categories, tags…"
              aria-label="Search catalog"
            />
            <button className="btn violet" type="submit">
              SEARCH <ArrowRight size={16} />
            </button>
          </form>
        )}
      </header>
    </>
  );
}
function Heading({
  tag,
  title,
  action,
  to,
}: {
  tag: string;
  title: string;
  action?: string;
  to?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">
          <i />
          {tag}
        </div>
        <h2>{title}</h2>
      </div>
      {action && to && (
        <Link to={to} className="text-link">
          {action} <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}
function Newsletter() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setNote("");
    try {
      await client.catalog.subscribe({ email: String(data.get("email")), consent: true });
      form.reset();
      setNote("You’re on the list.");
    } catch {
      setNote("Could not subscribe. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="newsletter">
      <div>
        <div className="eyebrow">
          <i /> INCOMING TRANSMISSIONS
        </div>
        <h2>GET THE SIGNAL.</h2>
        <p>First access to new drops, campaigns and studio updates.</p>
      </div>
      <form onSubmit={submit}>
        <div className="subscribe-line">
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Email address"
            required
            aria-label="Email address"
          />
          <button className="btn violet" disabled={busy}>
            {busy ? "JOINING…" : "JOIN THE LIST"} <ArrowRight size={17} />
          </button>
        </div>
        <label className="check-line">
          <input
            aria-label="Agree to receive studio updates"
            name="consent"
            type="checkbox"
            required
          />{" "}
          I agree to receive SPECTRAX STUDIOS updates. <Link to="/privacy">Privacy</Link>
        </label>
        <output className="form-note">{note}</output>
      </form>
    </section>
  );
}
function channels(site?: Store["site"], message = "") {
  if (!site) return [];
  return [
    {
      label: "WhatsApp",
      url: site.whatsapp
        ? `https://wa.me/${site.whatsapp.slice(1)}${message ? "?text=" + encodeURIComponent(message) : ""}`
        : "",
      icon: MessageCircle,
    },
    { label: "Call studio", url: site.phone ? `tel:${site.phone}` : "", icon: Phone },
    { label: "Instagram", url: site.instagram, icon: Instagram },
    { label: "TikTok", url: site.tiktok, icon: Globe2 },
    { label: "Facebook", url: site.facebook, icon: Facebook },
    {
      label: "Email",
      url: site.email
        ? `mailto:${site.email}${message ? "?subject=" + encodeURIComponent("SPECTRAX STUDIOS inquiry") + "&body=" + encodeURIComponent(message) : ""}`
        : "",
      icon: Mail,
    },
  ].filter((x) => x.url);
}
function ContactLinks({
  site,
  message,
  product,
}: {
  site?: Store["site"];
  message?: string;
  product?: string;
}) {
  const c = channels(site, message);
  return c.length ? (
    <div className="contact-links">
      {c.map(({ label, url, icon: Icon }) => (
        <a
          key={label}
          className="btn outline"
          href={url}
          target={url.startsWith("https:") ? "_blank" : undefined}
          rel="noreferrer"
          onClick={() => {
            if (site?.analytics) track("contact", location.pathname, product);
          }}
        >
          <Icon size={17} />
          {label}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </div>
  ) : (
    <p className="muted">Studio contact details haven’t been published yet.</p>
  );
}
function Footer({ site }: { site?: Store["site"] }) {
  const social = channels(site);
  return (
    <footer className="footer">
      <div className="footer-main">
        <div>
          <Logo />
          <p>CREATE. VISUALIZE. INNOVATE.</p>
        </div>
        <div>
          <b>EXPLORE</b>
          <Link to="/shop">Shop all</Link>
          <Link to="/collections">Collections</Link>
          <Link to="/about">The studio</Link>
        </div>
        <div>
          <b>INFORMATION</b>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/admin">Studio login</Link>
        </div>
        <div>
          <b>CONNECT</b>
          <div className="footer-social">
            {social.length ? (
              social.map(({ label, url, icon: Icon }) => (
                <a
                  key={label}
                  href={url}
                  aria-label={label}
                  target={url.startsWith("https:") ? "_blank" : undefined}
                  rel="noreferrer"
                  onClick={() => {
                    if (site?.analytics) track("contact", location.pathname);
                  }}
                >
                  <Icon size={17} />
                </a>
              ))
            ) : (
              <Link to="/contact">
                Studio inquiries <ArrowUpRight size={13} />
              </Link>
            )}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} SPECTRAX STUDIOS</span>
        <span>
          INDEPENDENT BY DESIGN <Mark />
        </span>
      </div>
    </footer>
  );
}
export function Shell({ children, store }: { children: ReactNode; store?: Store }) {
  const [path] = useLocation();
  useTrafficPage(path, !!store?.site.analytics);
  useEffect(() => {
    if (path === "/") {
      document.title = store?.site.seoTitle || "SPECTRAX STUDIOS — Future-facing streetwear";
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute(
          "content",
          store?.site.seoDescription || "Independent, future-facing streetwear.",
        );
    } else {
      const slug = path.split("/").at(-1);
      const item = path.startsWith("/product/")
        ? store?.products.find((p) => p.slug === slug)
        : path.startsWith("/collections/")
          ? store?.collections.find((c) => c.slug === slug)
          : undefined;
      const headings: Record<string, string> = {
        "/shop": "Shop",
        "/collections": "Collections",
        "/about": "About",
        "/contact": "Contact",
        "/privacy": "Privacy",
      };
      document.title = `${item?.name || headings[path] || "Explore"} | SPECTRAX STUDIOS`;
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute(
          "content",
          item?.description ||
            store?.site.seoDescription ||
            "Independent, future-facing streetwear.",
        );
    }
    window.scrollTo(0, 0);
  }, [path, store]);
  return (
    <>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <Header banner={store?.site.banner} />
      <main id="content">{children}</main>
      <Footer site={store?.site} />
    </>
  );
}
function Card({ p, currency }: { p: Product; currency?: string }) {
  const photo = mediaURL(p.images[0]?.ref);
  const flags = p.limited ? "LIMITED" : p.fresh ? "NEW DROP" : p.sale !== null ? "ON SALE" : "";
  return (
    <Link to={`/product/${p.slug}`} className="product-card">
      <div className="product-image">
        {photo && <img src={photo} alt={p.name} loading="lazy" />}
        {flags && <span className={"card-tag " + (p.limited ? "limited" : "")}>{flags}</span>}
        <span className="card-open">
          <ArrowUpRight size={19} />
        </span>
      </div>
      <div className="product-meta">
        <div>
          <small>{p.category}</small>
          <h3>{p.name}</h3>
        </div>
        <span>
          {p.sale !== null && <del>{cash(p.price, currency)}</del>}{" "}
          {cash(p.sale ?? p.price, currency)}
        </span>
      </div>
    </Link>
  );
}
function ProductGrid({ items, store }: { items: Product[]; store?: Store }) {
  return (
    <div className="product-grid">
      {items.map((p) => (
        <Card key={p.id} p={p} currency={store?.site.currency} />
      ))}
    </div>
  );
}
function CollectionGrid({ items }: { items: Store["collections"] }) {
  return (
    <div className="collection-grid">
      {items.map((c, i) => (
        <Link className="collection-card" to={`/collections/${c.slug}`} key={c.id}>
          {c.image && <img loading="lazy" src={mediaURL(c.image)} alt="" />}
          <div>
            <span className="mono">COLLECTION / 0{i + 1}</span>
            <h3>{c.name}</h3>
            <ArrowUpRight size={23} />
          </div>
        </Link>
      ))}
    </div>
  );
}
const Wait = ({ error }: { error?: boolean }) => (
  <output className="wait">
    {error ? "Could not load the catalog. Refresh to try again." : "Loading the studio…"}
  </output>
);
export function Home() {
  const { data, isLoading, isError } = useStore();
  const list = data?.products ?? [];
  const spotlight = list.filter((p) => p.fresh || p.featured || p.limited);
  const picks = spotlight.length ? spotlight : list;
  return (
    <Shell store={data}>
      <section className="hero">
        <img
          className="hero-image"
          src="/images/hero.webp"
          fetchPriority="high"
          alt="Monochrome streetwear editorial with a hooded silhouette"
        />
        <div className="hero-overlay" />
        <div className="hero-grid" />
        <div className="hero-content">
          <div className="eyebrow">
            <span className="status-dot" /> <span>DROP 01</span>
            <span className="hero-separator" /> THE ORIGIN SERIES
          </div>
          <h1>
            SPECTRAX
            <br />
            <span>STUDIOS</span>
            <b>.</b>
          </h1>
          <p className="hero-motto">CREATE. VISUALIZE. INNOVATE.</p>
          <p className="hero-description">
            Future-facing streetwear. Built for those who create their own frequency.
          </p>
          <Link to="/shop" className="btn violet hero-cta">
            SHOP THE DROP <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="hero-index">
          <span>CAMPAIGN 01</span>
          <span>FIG. 01 / ORIGIN</span>
          <svg viewBox="0 0 78 12" aria-hidden="true" width="78" height="12">
            <path
              d="M1 0v12m4-12v12m4-12v12m2-12v12m5-12v12m2-12v12m5-12v12m2-12v12m2-12v12m5-12v12m3-12v12m3-12v12m5-12v12m7-12v12m2-12v12m5-12v12m2-12v12m2-12v12m4-12v12m6-12v12m3-12v12m2-12v12"
              stroke="currentColor"
            />
          </svg>
        </div>
        <a className="hero-scroll" href="#new-drops" aria-label="Scroll to new drops">
          <ArrowDown size={17} />
        </a>
        <span className="frame-corner corner-top" />
        <span className="frame-corner corner-bottom" />
      </section>
      <div className="manifesto" aria-label="Create. Visualize. Innovate.">
        <Asterisk />
        <span>CREATE.</span>
        <Asterisk />
        <span>VISUALIZE.</span>
        <Asterisk />
        <span>INNOVATE.</span>
        <Asterisk />
        <span className="ribbon-extra">SPECTRAX STUDIOS</span>
        <Asterisk className="ribbon-extra" />
      </div>
      <section id="new-drops" className="section">
        <Heading tag="01 / THE LATEST" title="NEW DROPS" action="VIEW ALL PRODUCTS" to="/shop" />
        {isLoading || isError ? (
          <Wait error={isError} />
        ) : picks.length ? (
          <ProductGrid items={picks.slice(0, 4)} store={data} />
        ) : (
          <div className="wait">The next drop is in development.</div>
        )}
      </section>
      <section className="campaign">
        <img
          src="/images/campaign.webp"
          loading="lazy"
          alt="SPECTRAX campaign reference in a concrete space"
        />
        <div>
          <div className="eyebrow">
            <i /> THE ORIGIN SERIES / 01
          </div>
          <h2>
            THE FUTURE
            <br />
            TAKES FORM.
          </h2>
          <p>Defined by silhouette, not by rules.</p>
          <Link
            to={
              data?.collections.some((c) => c.slug === "first-drop")
                ? "/collections/first-drop"
                : "/collections"
            }
            className="btn outline"
          >
            EXPLORE THE CAMPAIGN <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      {!!data?.collections.length && (
        <section className="section">
          <Heading
            tag="02 / THE ARCHIVE"
            title="COLLECTIONS"
            action="VIEW COLLECTIONS"
            to="/collections"
          />
          <CollectionGrid items={data.collections.slice(0, 4)} />
        </section>
      )}
      <section className="story-band">
        <Mark />
        <div>
          <div className="eyebrow">
            <i /> 03 / THE STUDIO
          </div>
          <h2>NOT MADE TO BLEND IN.</h2>
          <p>
            SPECTRAX STUDIOS is an independent streetwear studio exploring what happens when quiet
            design meets bold proportion.
          </p>
          <Link to="/about" className="text-link">
            OUR STORY <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
      <Newsletter />
    </Shell>
  );
}
export function Shop() {
  const { data, isLoading, isError } = useStore();
  const query = useSearch();
  const incoming = new URLSearchParams(query).get("q") ?? "";
  const [q, setQ] = useState(incoming);
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("latest");
  const [stock, setStock] = useState(false);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  useEffect(() => setQ(incoming), [incoming]);
  const all = useMemo(() => data?.products ?? [], [data?.products]);
  const sizes = [...new Set(all.flatMap((p) => p.variants.map((v) => v.size)))];
  const colors = [...new Set(all.flatMap((p) => p.variants.map((v) => v.color)))];
  const filtered = useMemo(
    () =>
      all
        .filter(
          (p) =>
            (category === "All" || p.category === category) &&
            `${p.name} ${p.category} ${p.description} ${p.tags}`
              .toLowerCase()
              .includes(q.trim().toLowerCase()) &&
            (!(size || color || stock) ||
              p.variants.some(
                (v) =>
                  (!stock || v.available) &&
                  (!size || size === v.size) &&
                  (!color || color === v.color),
              )),
        )
        .sort((a, b) =>
          sort === "low"
            ? (a.sale ?? a.price) - (b.sale ?? b.price)
            : sort === "high"
              ? (b.sale ?? b.price) - (a.sale ?? a.price)
              : sort === "name"
                ? a.name.localeCompare(b.name)
                : 0,
        ),
    [all, q, category, stock, sort, size, color],
  );
  return (
    <Shell store={data}>
      <div className="page-top">
        <div className="eyebrow">
          <i /> THE CATALOG
        </div>
        <h1>SHOP ALL.</h1>
        <p>Explore the SPECTRAX STUDIOS lineup.</p>
      </div>
      <section className="section shop-section">
        <div className="category-tabs" aria-label="Filter by category">
          {["All", ...categories].map((c) => (
            <button
              aria-pressed={c === category}
              key={c}
              className={c === category ? "active" : ""}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="shop-tools">
          <label>
            <Search size={17} />
            <input
              placeholder="Search the catalog"
              aria-label="Search the catalog"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <label>
            <SlidersHorizontal size={16} />
            <select
              value={sort}
              aria-label="Sort products"
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="latest">Latest</option>
              <option value="name">Name A–Z</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </label>
          {sizes.length > 0 && (
            <select aria-label="Filter size" value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="">All sizes</option>
              {sizes.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
          {colors.length > 0 && (
            <select
              aria-label="Filter color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            >
              <option value="">All colors</option>
              {colors.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
          <label className="check-line">
            <input
              aria-label="In stock only"
              type="checkbox"
              checked={stock}
              onChange={(e) => setStock(e.target.checked)}
            />{" "}
            In stock
          </label>
        </div>
        <p className="mono results-count">
          {filtered.length} {filtered.length === 1 ? "PRODUCT" : "PRODUCTS"}
        </p>
        {isLoading || isError ? (
          <Wait error={isError} />
        ) : filtered.length ? (
          <ProductGrid items={filtered} store={data} />
        ) : (
          <div className="wait">
            No pieces match these filters.{" "}
            <button
              className="text-link"
              onClick={() => {
                setQ("");
                setCategory("All");
                setStock(false);
                setSize("");
                setColor("");
              }}
            >
              CLEAR FILTERS
            </button>
          </div>
        )}
      </section>
    </Shell>
  );
}
export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  return <ProductBody key={slug} slug={slug ?? ""} />;
}
function ProductBody({ slug }: { slug: string }) {
  const { data, isLoading, isError } = useStore();
  const p = data?.products.find((x) => x.slug === slug);
  const [image, setImage] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [show, setShow] = useState(false);
  const [note, setNote] = useState("");
  if (!p)
    return (
      <Shell store={data}>
        {isLoading || isError ? <Wait error={isError} /> : <Missing label="PIECE NOT FOUND." />}
      </Shell>
    );
  const colors = [...new Set(p.variants.map((v) => v.color))];
  const sizes = [
    ...new Set(p.variants.filter((v) => !color || v.color === color).map((v) => v.size)),
  ];
  const selected = p.variants.find((v) => v.size === size && v.color === color);
  const noStock = !!p.variants.length && !p.variants.some((v) => v.available);
  const message = `Hi SPECTRAX STUDIOS! I'm interested in ${p.name}${size ? ` / ${size}` : ""}${color ? ` / ${color}` : ""}. Could you confirm availability and delivery options? ${location.href}`;
  return (
    <Shell store={data}>
      <section className="section product-section">
        <div className="breadcrumbs">
          <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / {p.name}
        </div>
        <div className="detail-grid">
          <div>
            <div className="detail-image">
              {p.images[image] && (
                <img
                  src={mediaURL(p.images[image].ref)}
                  alt={`${p.name} — ${p.images[image].angle}`}
                />
              )}
            </div>
            {p.images.length > 1 && (
              <div className="thumbs">
                {p.images.map((im, i) => (
                  <button
                    aria-pressed={image === i}
                    aria-label={im.angle}
                    onClick={() => setImage(i)}
                    key={i}
                  >
                    <img src={mediaURL(im.ref)} alt={im.angle} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="detail-copy">
            <div className="eyebrow">
              <i /> {p.category} {p.limited ? " / LIMITED EDITION" : ""}
            </div>
            <h1>{p.name}</h1>
            <p className="detail-price">
              {p.sale !== null && <del>{cash(p.price, data?.site.currency)}</del>}{" "}
              {cash(p.sale ?? p.price, data?.site.currency)}
            </p>
            <p className="description">{p.description}</p>
            {p.sample ? (
              <div className="product-notice">
                EDITORIAL SAMPLE — This piece is a catalog concept, not available to purchase.
              </div>
            ) : (
              <>
                {colors.length > 0 && (
                  <div className="option-group">
                    <b>COLOR</b>
                    <div>
                      {colors.map((c) => (
                        <button
                          aria-pressed={color === c}
                          key={c}
                          onClick={() => {
                            setColor(c);
                            setSize("");
                          }}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {sizes.length > 0 && (
                  <div className="option-group">
                    <b>SIZE</b>
                    <div>
                      {sizes.map((s) => (
                        <button aria-pressed={size === s} key={s} onClick={() => setSize(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="mono availability">
                  {noStock || (selected && !selected.available)
                    ? "OUT OF STOCK"
                    : selected?.available
                      ? "AVAILABLE TO INQUIRE"
                      : "CONTACT THE STUDIO FOR AVAILABILITY"}
                </p>
                <button
                  className="btn violet"
                  aria-expanded={show}
                  disabled={noStock || (!!selected && !selected.available)}
                  onClick={() => setShow(!show)}
                >
                  CONTACT TO BUY {show ? <X size={18} /> : <ArrowUpRight size={18} />}
                </button>
                {show && (
                  <div className="inquiry-panel">
                    <p>
                      Contact the studio to arrange purchase, confirm delivery options and get a
                      shipping quote. No payment is taken on this site.
                    </p>
                    <ContactLinks site={data?.site} message={message} product={p.slug} />
                  </div>
                )}
              </>
            )}
            <button
              className="text-link share-link"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  setNote("Link copied");
                } catch {
                  setNote("Copy the URL from your address bar.");
                }
              }}
            >
              <Share2 size={15} /> SHARE PIECE
            </button>
            <output className="muted">{note}</output>
          </div>
        </div>
      </section>
    </Shell>
  );
}
export function Collections() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = useStore();
  const c = data?.collections.find((g) => g.slug === slug);
  const items = data?.products.filter((p) => p.collection === c?.id) ?? [];
  return (
    <Shell store={data}>
      {isLoading || isError ? (
        <Wait error={isError} />
      ) : slug && !c ? (
        <Missing label="COLLECTION NOT FOUND." />
      ) : (
        <>
          <div className={`page-top ${c?.image ? "collection-hero" : ""}`}>
            {c?.image && <img src={mediaURL(c.image)} alt="" />}
            <div>
              <div className="eyebrow">
                <i /> THE ARCHIVE
              </div>
              <h1>{c?.name || "COLLECTIONS."}</h1>
              <p>
                {c?.description ||
                  "Explore the ideas and silhouettes behind each SPECTRAX release."}
              </p>
            </div>
          </div>
          <section className="section shop-section">
            {c ? (
              items.length ? (
                <ProductGrid items={items} store={data} />
              ) : (
                <div className="wait">No pieces have been published in this collection yet.</div>
              )
            ) : data?.collections.length ? (
              <CollectionGrid items={data.collections} />
            ) : (
              <div className="wait">No collections have been published yet.</div>
            )}
          </section>
        </>
      )}
    </Shell>
  );
}
export function About() {
  const { data } = useStore();
  return (
    <Shell store={data}>
      <div className="page-top">
        <div className="eyebrow">
          <i /> INDEPENDENT BY DESIGN
        </div>
        <h1>THE STUDIO.</h1>
        <p>CREATE. VISUALIZE. INNOVATE.</p>
      </div>
      <div className="section about-grid">
        <img src="/images/future.webp" alt="Monochrome hooded portrait" />
        <div>
          <div className="eyebrow">
            <i /> THE SPECTRAX POINT OF VIEW
          </div>
          <h2>DESIGN WITHOUT NOISE.</h2>
          <p>
            SPECTRAX STUDIOS is an independent streetwear studio built around a simple idea: what
            you wear can express how you see the world. We work with a restrained palette so
            proportion, texture and small details can do the talking.
          </p>
          <p>
            Each drop is a space to test ideas and take them further. Create the idea. Visualize its
            form. Innovate until the result feels unmistakably yours.
          </p>
          <Link className="btn violet" to="/collections">
            EXPLORE COLLECTIONS <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
      <Newsletter />
    </Shell>
  );
}
export function Contact() {
  const { data } = useStore();
  return (
    <Shell store={data}>
      <div className="page-top">
        <div className="eyebrow">
          <i /> DIRECT LINE
        </div>
        <h1>CONTACT.</h1>
        <p>Product inquiries, delivery and collaborations.</p>
      </div>
      <section className="section contact-page">
        <h2>TALK TO THE STUDIO.</h2>
        <p>
          To buy a piece, share its name, your preferred size and color, and your delivery country.
          We’ll confirm availability and shipping directly.
        </p>
        <ContactLinks site={data?.site} />
        {data?.site.promoCode && (
          <div className="product-notice">
            <b>STUDIO OFFER: {data.site.promoCode}</b>
            <p>{data.site.promoTerms || "Mention this code when contacting the studio."}</p>
          </div>
        )}
      </section>
    </Shell>
  );
}
export function Privacy() {
  const { data } = useStore();
  return (
    <Shell store={data}>
      <div className="page-top">
        <div className="eyebrow">
          <i /> STUDIO INFORMATION
        </div>
        <h1>PRIVACY.</h1>
      </div>
      <section className="section contact-page">
        <h2>WHAT WE COLLECT</h2>
        <p>
          We use randomly generated browser and session identifiers to measure page visits, product
          views and clicks to contact the studio. Our studio reports do not store IP addresses or
          message contents. Country is shown only when coarse region data is available from the
          hosting platform. The studio’s analytics respect browser Do Not Track and Global Privacy
          Control signals.
        </p>
        <p>
          When you subscribe, we store your email address. Ask the studio to remove it at any time.
          Contacting us through a social app or phone is governed by the provider you choose. This
          site does not process payments.
        </p>
        <Link className="text-link" to="/contact">
          CONTACT THE STUDIO <ArrowUpRight size={15} />
        </Link>
      </section>
    </Shell>
  );
}
function Missing({ label }: { label: string }) {
  return (
    <div className="page-top">
      <h1>{label}</h1>
      <Link to="/shop" className="btn violet">
        BACK TO SHOP <ArrowRight size={16} />
      </Link>
    </div>
  );
}
export function NotFound() {
  const { data } = useStore();
  return (
    <Shell store={data}>
      <Missing label="PAGE NOT FOUND." />
    </Shell>
  );
}
