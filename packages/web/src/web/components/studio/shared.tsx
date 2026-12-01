import { useEffect, useRef, useState, type ReactNode } from "react";
import { Upload, X } from "lucide-react";
import { client } from "../../lib/api";
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="studio-empty">{children}</div>;
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : "Could not save this change.";
}
export function useImageRefs(ids: string[]) {
  const [urls, setURLs] = useState<Record<string, string>>({});
  const key = ids.filter(Boolean).join(",");
  useEffect(() => {
    let gone = false;
    if (key)
      client.media
        .preview({ ids: [...new Set(key.split(","))] })
        .then((u) => {
          if (!gone) setURLs(u);
        })
        .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [key]);
  return urls;
}
async function convert(file: File) {
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const ratio = Math.min(1, 1900 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((ok, no) =>
      canvas.toBlob(
        (b) => (b ? ok(b) : no(new Error("Unsupported photo format. Try JPEG or PNG."))),
        "image/webp",
        0.86,
      ),
    );
  } finally {
    URL.revokeObjectURL(source);
  }
}
export function ImagePicker({
  refs,
  onAdd,
  onRemove,
  labels,
  onLabel,
  max = 15,
}: {
  refs: string[];
  onAdd: (ids: string[]) => void;
  onRemove: (i: number) => void;
  labels?: string[];
  onLabel?: (i: number, value: string) => void;
  max?: number;
}) {
  const urls = useImageRefs(refs);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="upload-panel">
      <div className="preview-images">
        {refs.map((id, i) => (
          <div key={id} className="preview-tile">
            {urls[id] ? (
              <img src={urls[id]} alt={labels?.[i] || "Uploaded design"} />
            ) : (
              <div className="image-wait">Preview pending</div>
            )}
            <button type="button" aria-label="Remove image" onClick={() => onRemove(i)}>
              <X size={15} />
            </button>
            {onLabel && (
              <input
                aria-label={`View label for photo ${i + 1}`}
                placeholder="e.g. Front"
                value={labels?.[i] || ""}
                onChange={(e) => onLabel(i, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>
      {refs.length < max && (
        <>
          <input
            aria-label="Select design images"
            ref={fileRef}
            hidden
            type="file"
            accept="image/*"
            multiple={max > 1}
            onChange={async (e) => {
              const picked = [...(e.currentTarget.files ?? [])].slice(0, max - refs.length);
              e.currentTarget.value = "";
              if (!picked.length) return;
              setBusy(true);
              setError("");
              const added: string[] = [];
              try {
                for (const file of picked) {
                  const blob = await convert(file);
                  if (blob.type !== "image/webp" || blob.size > 4000000)
                    throw new Error("Could not prepare this photo. Try a smaller JPEG or PNG.");
                  const { id, put } = await client.media.prepare({
                    name: file.name || "design.webp",
                    size: blob.size,
                  });
                  const response = await fetch(put, {
                    method: "PUT",
                    headers: { "Content-Type": "image/webp" },
                    body: blob,
                  });
                  if (!response.ok) throw new Error("Photo upload failed. Try again.");
                  added.push(id);
                }
              } catch (e) {
                setError(message(e));
              } finally {
                if (added.length) onAdd(added);
                setBusy(false);
              }
            }}
          />
          <button
            type="button"
            className="btn outline"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
          >
            <Upload size={15} />
            {busy ? "UPLOADING…" : "UPLOAD PHOTOS"}
          </button>
        </>
      )}
      {error && (
        <p className="studio-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
