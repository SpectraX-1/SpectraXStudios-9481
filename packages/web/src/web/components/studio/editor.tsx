import { useState } from "react";
import { Plus, Trash2, Eye, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { client } from "../../lib/api";
import { cash, categories, slugify } from "../../lib/store";
import type { Studio } from "../../queries/store";
import { Field, ImagePicker, message, useImageRefs } from "./shared";
type Item = Studio["items"][number];
export function ProductEditor({
  item,
  data,
  done,
}: {
  item?: Item;
  data: Studio;
  done: () => void;
}) {
  const [name, SN] = useState(item?.name ?? "");
  const [slug, SS] = useState(item?.slug ?? "");
  const [description, SD] = useState(item?.description ?? "");
  const [category, SC] = useState(item?.category ?? categories[0]);
  const [collection, SG] = useState(item?.collection ?? "");
  const [tags, ST] = useState(item?.tags ?? "");
  const [price, SP] = useState(item ? String(item.price / 100) : "");
  const [sale, SL] = useState(
    item?.sale === null || item?.sale === undefined ? "" : String(item.sale / 100),
  );
  const [images, SI] = useState(item?.images ?? []);
  const [variants, SV] = useState(item?.variants ?? []);
  const [featured, SF] = useState(item?.featured ?? false);
  const [fresh, SW] = useState(item?.fresh ?? false);
  const [limited, SX] = useState(item?.limited ?? false);
  const [preview, render] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const previews = useImageRefs(preview ? images.map((x) => x.ref) : []);
  async function save(status: "draft" | "published" | "archived") {
    setBusy(true);
    setError("");
    try {
      if (!name.trim() || !(slug || slugify(name)))
        throw new Error("Enter a product name and URL slug.");
      if (price === "" || !Number.isFinite(+price) || +price < 0)
        throw new Error("Enter a valid price.");
      if (sale !== "" && (!Number.isFinite(+sale) || +sale < 0 || +sale >= +price))
        throw new Error("Sale price must be lower than the regular price.");
      if (
        variants.some(
          (v) => !v.size.trim() || !v.color.trim() || v.stock < 0 || !Number.isInteger(v.stock),
        )
      )
        throw new Error("Each variant needs a size, color and nonnegative whole stock count.");
      if (status === "published" && !images.length)
        throw new Error("Upload at least one photo before publishing.");
      await client.admin.product({
        id: item?.id,
        name,
        slug: slug || slugify(name),
        description,
        category: category as Parameters<typeof client.admin.product>[0]["category"],
        collection,
        tags,
        price: Math.round(Number(price) * 100),
        sale: sale === "" ? null : Math.round(Number(sale) * 100),
        images,
        variants,
        featured,
        fresh,
        limited,
        status,
      });
      done();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="studio-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save(item?.status === "published" ? "published" : "draft");
      }}
    >
      <div className="studio-panel">
        <h2>Product details</h2>
        <div className="form-grid">
          <Field label="Name">
            <input
              aria-label="Product name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => {
                SN(e.target.value);
                if (!item) SS(slugify(e.target.value));
              }}
            />
          </Field>
          <Field label="URL slug">
            <input
              aria-label="URL slug"
              maxLength={120}
              value={slug}
              onChange={(e) => SS(e.target.value)}
              placeholder="product-name"
            />
          </Field>
          <Field label="Category">
            <select value={category} onChange={(e) => SC(e.target.value)}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Collection">
            <select value={collection} onChange={(e) => SG(e.target.value)}>
              <option value="">None</option>
              {data.groups.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.published ? "" : " (draft)"}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`Price (${data.site.currency})`}>
            <input
              aria-label="Regular price"
              type="number"
              min="0"
              step=".01"
              value={price}
              onChange={(e) => SP(e.target.value)}
              required
            />
          </Field>
          <Field label="Sale price (optional)">
            <input
              aria-label="Sale price"
              type="number"
              min="0"
              step=".01"
              value={sale}
              onChange={(e) => SL(e.target.value)}
            />
          </Field>
          <Field label="Tags (comma-separated)">
            <input aria-label="Tags" value={tags} onChange={(e) => ST(e.target.value)} />
          </Field>
          <div className="field">
            <span>Merchandising</span>
            <div className="studio-checks">
              <label>
                <input
                  aria-label="Featured"
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => SF(e.target.checked)}
                />{" "}
                Featured
              </label>
              <label>
                <input
                  aria-label="New arrival"
                  type="checkbox"
                  checked={fresh}
                  onChange={(e) => SW(e.target.checked)}
                />{" "}
                New arrival
              </label>
              <label>
                <input
                  aria-label="Limited edition"
                  type="checkbox"
                  checked={limited}
                  onChange={(e) => SX(e.target.checked)}
                />{" "}
                Limited edition
              </label>
            </div>
          </div>
        </div>
        <Field label="Description">
          <textarea
            aria-label="Description"
            rows={4}
            maxLength={5000}
            value={description}
            onChange={(e) => SD(e.target.value)}
          />
        </Field>
      </div>
      <div className="studio-panel">
        <h2>Design gallery</h2>
        <p className="muted">
          Upload photos, sketches or mockups from your phone. First image is the cover; label
          additional views Front, Back or Side. Draft media stays private.
        </p>
        <ImagePicker
          refs={images.map((i) => i.ref)}
          labels={images.map((i) => i.angle)}
          onAdd={(ids) =>
            SI((old) => [
              ...old,
              ...ids.map((ref, i) => ({
                ref,
                angle: ["Front", "Back", "Side"][old.length + i] ?? "Detail",
              })),
            ])
          }
          onRemove={(i) => SI(images.filter((_, j) => j !== i))}
          onLabel={(i, angle) => SI(images.map((x, j) => (i === j ? { ...x, angle } : x)))}
        />
      </div>
      <div className="studio-panel">
        <div className="studio-row">
          <h2>Variants and stock</h2>
          <button
            className="btn outline"
            type="button"
            onClick={() => SV([...variants, { size: "", color: "", stock: 0 }])}
          >
            <Plus size={15} /> ADD VARIANT
          </button>
        </div>
        {!variants.length && (
          <p className="muted">Without variants, visitors can contact you to check availability.</p>
        )}
        {variants.map((v, i) => (
          <div className="variant-line" key={i}>
            <Field label="Size">
              <input
                aria-label="Variant size"
                value={v.size}
                placeholder="M"
                onChange={(e) =>
                  SV(variants.map((a, j) => (j === i ? { ...a, size: e.target.value } : a)))
                }
              />
            </Field>
            <Field label="Color">
              <input
                aria-label="Variant color"
                value={v.color}
                placeholder="Black"
                onChange={(e) =>
                  SV(variants.map((a, j) => (j === i ? { ...a, color: e.target.value } : a)))
                }
              />
            </Field>
            <Field label="Stock">
              <input
                aria-label="Variant stock"
                type="number"
                min="0"
                step="1"
                value={v.stock}
                onChange={(e) =>
                  SV(
                    variants.map((a, j) => (j === i ? { ...a, stock: Number(e.target.value) } : a)),
                  )
                }
              />
            </Field>
            <button
              type="button"
              className="icon"
              aria-label="Remove variant"
              onClick={() => SV(variants.filter((_, j) => j !== i))}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      {preview && (
        <div className="studio-panel studio-preview">
          <div className="eyebrow">
            <i /> PRIVATE PRODUCT PREVIEW
          </div>
          <h2>{name || "Untitled piece"}</h2>
          <p>{cash(Math.round(Number(sale || price) * 100) || 0, data.site.currency)}</p>
          <p>{description}</p>
          <div className="preview-images">
            {images.map(
              (x) =>
                previews[x.ref] && (
                  <figure className="preview-tile" key={x.ref}>
                    <img src={previews[x.ref]} alt={x.angle} />
                    <figcaption>{x.angle}</figcaption>
                  </figure>
                ),
            )}
          </div>
        </div>
      )}
      {error && (
        <p className="studio-error" role="alert">
          {error}
        </p>
      )}
      <div className="studio-actions">
        <button type="button" className="btn outline" onClick={() => render(!preview)}>
          <Eye size={16} /> {preview ? "HIDE PREVIEW" : "PREVIEW"}
        </button>
        <button
          type="button"
          className="btn outline"
          disabled={busy}
          onClick={() => void save("draft")}
        >
          {item?.status === "published" ? "UNPUBLISH TO DRAFT" : "SAVE DRAFT"}
        </button>
        {item && item.status !== "archived" && (
          <button
            type="button"
            className="btn outline"
            disabled={busy}
            onClick={() => void save("archived")}
          >
            ARCHIVE
          </button>
        )}
        <button
          type="button"
          className="btn violet"
          disabled={busy}
          onClick={() => void save("published")}
        >
          {busy ? "SAVING…" : item?.status === "published" ? "SAVE PUBLISHED" : "PUBLISH PRODUCT"}{" "}
          <ArrowUpRight size={16} />
        </button>
        {item?.status === "published" && (
          <Link to={`/product/${item.slug}`} className="btn outline">
            VIEW LIVE
          </Link>
        )}
      </div>
    </form>
  );
}
export function CollectionEditor({
  item,
  done,
}: {
  item?: Studio["groups"][number];
  done: () => void;
}) {
  const [name, A] = useState(item?.name ?? "");
  const [slug, B] = useState(item?.slug ?? "");
  const [description, C] = useState(item?.description ?? "");
  const [image, D] = useState(item?.image ?? "");
  const [published, E] = useState(item?.published ?? false);
  const [busy, F] = useState(false);
  const [error, G] = useState("");
  return (
    <form
      className="studio-panel studio-form"
      onSubmit={async (e) => {
        e.preventDefault();
        F(true);
        G("");
        try {
          await client.admin.collection({
            id: item?.id,
            name,
            slug: slug || slugify(name),
            description,
            image,
            published,
          });
          done();
        } catch (e) {
          G(message(e));
        } finally {
          F(false);
        }
      }}
    >
      <h2>{item ? "Edit collection" : "New collection"}</h2>
      <div className="form-grid">
        <Field label="Name">
          <input
            aria-label="Collection name"
            required
            value={name}
            onChange={(e) => {
              A(e.target.value);
              if (!item) B(slugify(e.target.value));
            }}
          />
        </Field>
        <Field label="URL slug">
          <input aria-label="URL slug" required value={slug} onChange={(e) => B(e.target.value)} />
        </Field>
      </div>
      <Field label="Description">
        <textarea
          aria-label="Description"
          rows={3}
          value={description}
          onChange={(e) => C(e.target.value)}
        />
      </Field>
      <ImagePicker
        max={1}
        refs={image ? [image] : []}
        onAdd={(ids) => D(ids[0] ?? "")}
        onRemove={() => D("")}
      />
      <label className="check-line">
        <input
          aria-label="Publish collection"
          type="checkbox"
          checked={published}
          onChange={(e) => E(e.target.checked)}
        />{" "}
        Publish collection
      </label>
      {error && (
        <p className="studio-error" role="alert">
          {error}
        </p>
      )}
      <button className="btn violet" disabled={busy}>
        {busy ? "SAVING…" : "SAVE COLLECTION"}
      </button>
    </form>
  );
}
