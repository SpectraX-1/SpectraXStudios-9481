import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export * from "./auth-schema";
const id = () => text("id").primaryKey();
export type Variant = { size: string; color: string; stock: number };
export type Gallery = { ref: string; angle: string };
export type SiteSettings = {
  phone: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  facebook: string;
  email: string;
  banner: string;
  seoTitle: string;
  seoDescription: string;
  currency: string;
  samples: boolean;
  analytics: boolean;
  promoCode: string;
  promoTerms: string;
  lowStock: number;
};
export const products = sqliteTable("products", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  collection: text("collection").notNull(),
  tags: text("tags").notNull(),
  status: text("status").notNull(),
  price: integer("price").notNull(),
  sale: integer("sale"),
  images: text("images", { mode: "json" }).$type<Gallery[]>().notNull(),
  variants: text("variants", { mode: "json" }).$type<Variant[]>().notNull(),
  featured: integer("featured", { mode: "boolean" }).notNull(),
  fresh: integer("fresh", { mode: "boolean" }).notNull(),
  limited: integer("limited", { mode: "boolean" }).notNull(),
  created: integer("created").notNull(),
});
export const collections = sqliteTable("collections", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  image: text("image").notNull(),
  published: integer("published", { mode: "boolean" }).notNull(),
});
export const settings = sqliteTable("site_settings", {
  id: id(),
  data: text("data", { mode: "json" }).$type<SiteSettings>().notNull(),
});
export const subscribers = sqliteTable("subscribers", {
  email: text("email").primaryKey(),
  created: integer("created").notNull(),
});
export const events = sqliteTable(
  "traffic_events",
  {
    id: id(),
    visitor: text("visitor").notNull(),
    session: text("session").notNull(),
    path: text("path").notNull(),
    type: text("type").notNull(),
    item: text("item").notNull(),
    source: text("source").notNull(),
    device: text("device").notNull(),
    country: text("country").notNull(),
    created: integer("created").notNull(),
  },
  (t) => [index("traffic_created").on(t.created)],
);
export const sales = sqliteTable("manual_sales", {
  id: id(),
  customer: text("customer").notNull(),
  contact: text("contact").notNull(),
  delivery: text("delivery").notNull(),
  item: text("item").notNull(),
  quantity: integer("quantity").notNull(),
  total: integer("total").notNull(),
  status: text("status").notNull(),
  created: integer("created").notNull(),
});
export const media = sqliteTable("media", {
  id: id(),
  name: text("name").notNull(),
  created: integer("created").notNull(),
});
