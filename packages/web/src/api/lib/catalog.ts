import { eq, desc } from "drizzle-orm";
import { db } from "../database";
import { collections, products, settings, type SiteSettings } from "../database/schema";
export const defaultSettings: SiteSettings = {
  phone: "",
  whatsapp: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  email: "",
  banner: "",
  seoTitle: "SPECTRAX STUDIOS — Future-facing streetwear",
  seoDescription:
    "Explore SPECTRAX STUDIOS. Independent, future-facing streetwear. CREATE. VISUALIZE. INNOVATE.",
  currency: "USD",
  samples: true,
  analytics: true,
  promoCode: "",
  promoTerms: "",
  lowStock: 3,
};
export const categories = [
  "T-shirts",
  "Hoodies",
  "Sweatshirts",
  "Jackets",
  "Pants",
  "Shorts",
  "Accessories",
] as const;
export const demoCollections = [
  {
    id: "demo-first",
    slug: "first-drop",
    name: "FIRST DROP",
    description:
      "The beginning of a new signal. Four silhouettes built around weight, proportion and intent.",
    image: "/images/campaign.webp",
    published: true,
  },
  {
    id: "demo-originals",
    slug: "spectrax-originals",
    name: "SPECTRAX ORIGINALS",
    description: "The permanent language of SPECTRAX. Familiar forms, reconsidered.",
    image: "/images/originals.webp",
    published: true,
  },
  {
    id: "demo-future",
    slug: "future-culture",
    name: "FUTURE CULTURE",
    description: "An ongoing study of how tomorrow might dress.",
    image: "/images/future.webp",
    published: true,
  },
  {
    id: "demo-limited",
    slug: "limited-edition",
    name: "LIMITED EDITION",
    description: "Small runs. No repeats.",
    image: "/images/limited.webp",
    published: true,
  },
];
export type Product = typeof products.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export const demoProducts: Product[] = [
  [
    "001",
    "Void Heavyweight Hoodie",
    "void-hoodie",
    "Hoodies",
    "hoodie",
    9800,
    "A deep-black heavyweight hoodie with a generous hood and a relaxed, sculpted fit. Shown as an editorial sample.",
  ],
  [
    "002",
    "Signal Oversized Tee",
    "signal-tee",
    "T-shirts",
    "tee",
    4800,
    "A clean oversized tee with a dropped shoulder and a wide, easy body. Shown as an editorial sample.",
  ],
  [
    "003",
    "Phantom Cargo Pant",
    "phantom-cargo",
    "Pants",
    "cargo",
    11500,
    "A full-length cargo silhouette with a relaxed leg and utility pocketing. Shown as an editorial sample.",
  ],
  [
    "004",
    "Eclipse Bomber",
    "eclipse-bomber",
    "Jackets",
    "bomber",
    16500,
    "A minimal bomber built around volume and a restrained finish. Shown as an editorial sample.",
  ],
].map(([id, name, slug, category, image, price, description], i) => ({
  id: `demo-${id}`,
  name: String(name),
  slug: String(slug),
  category: String(category),
  description: String(description),
  collection: "demo-first",
  tags: "monochrome, editorial",
  status: "published",
  price: Number(price),
  sale: null,
  images: [
    { ref: `/images/${image}.webp`, angle: "Editorial" },
    ...(i === 0 ? [{ ref: "/images/hoodie-detail.webp", angle: "Mood reference" }] : []),
  ],
  variants: [],
  featured: true,
  fresh: i < 2,
  limited: i === 3,
  created: 0,
}));
export async function readSettings() {
  const row = await db.query.settings.findFirst({ where: eq(settings.id, "global") });
  return { ...defaultSettings, ...row?.data };
}
export const listProducts = () =>
  db
    .select()
    .from(products)
    .where(eq(products.status, "published"))
    .orderBy(desc(products.created));
export const listCollections = () =>
  db.select().from(collections).where(eq(collections.published, true));
export const slugValid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const mediaValid = /^[a-f0-9-]{36}\.webp$/;
