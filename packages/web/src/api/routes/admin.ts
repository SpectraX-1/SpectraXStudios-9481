import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { owner } from "../middleware/owner";
import { db } from "../database";
import { products, collections, settings, subscribers, sales } from "../database/schema";
import { categories, mediaValid, slugValid, readSettings } from "../lib/catalog";
const id = z.uuid();
const slug = z.string().max(120).regex(slugValid);
const money = z.number().int().min(0).max(100000000);
const short = z.string().trim().max(120);
const image = z.string().regex(mediaValid);
const variant = z.object({
  size: short.min(1),
  color: short.min(1),
  stock: z.number().int().min(0).max(100000),
});
const statuses = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;
const website = z.union([
  z.literal(""),
  z.url().refine((v) => v.startsWith("https://"), "Use an HTTPS link"),
]);
const phone = z.union([
  z.literal(""),
  z
    .string()
    .regex(/^\+[1-9]\d{6,14}$/, "Use international format: + followed by country code and number"),
]);
const productInput = z
  .object({
    id: id.optional(),
    name: short.min(1),
    slug,
    description: z.string().trim().max(5000),
    category: z.enum(categories),
    collection: z.union([id, z.literal("")]),
    tags: short,
    status: z.enum(["draft", "published", "archived"]),
    price: money,
    sale: money.nullable(),
    images: z.array(z.object({ ref: image, angle: short.min(1) })).max(15),
    variants: z
      .array(variant)
      .max(120)
      .refine(
        (v) =>
          new Set(v.map((x) => `${x.size.toLowerCase()}|${x.color.toLowerCase()}`)).size ===
          v.length,
        "Duplicate size/color combinations",
      ),
    featured: z.boolean(),
    fresh: z.boolean(),
    limited: z.boolean(),
  })
  .refine((p) => p.sale === null || p.sale < p.price, "Sale price must be less than regular price")
  .refine(
    (p) => p.status !== "published" || p.images.length > 0,
    "Add at least one photo before publishing",
  );
export const admin = {
  session: owner.handler(({ context }) => ({ name: context.user.name, email: context.user.email })),
  data: owner.handler(async () => {
    const [items, groups, site, list, orders] = await Promise.all([
      db.select().from(products).orderBy(desc(products.created)),
      db.select().from(collections),
      readSettings(),
      db.select().from(subscribers).orderBy(desc(subscribers.created)),
      db.select().from(sales).orderBy(desc(sales.created)),
    ]);
    return { items, groups, site, list, orders };
  }),
  product: owner.input(productInput).handler(async ({ input }) => {
    const { id: existing, ...data } = input;
    const productId = existing ?? crypto.randomUUID();
    if (existing) {
      const [row] = await db
        .update(products)
        .set(data)
        .where(eq(products.id, existing))
        .returning({ id: products.id });
      if (!row) throw new ORPCError("NOT_FOUND");
    } else await db.insert(products).values({ id: productId, created: Date.now(), ...data });
    return { id: productId };
  }),
  deleteProduct: owner.input(z.object({ id })).handler(async ({ input }) => {
    await db.delete(products).where(eq(products.id, input.id));
    return true;
  }),
  stock: owner
    .input(
      z.object({
        id,
        variants: z
          .array(variant)
          .max(120)
          .refine(
            (v) =>
              new Set(v.map((x) => `${x.size.toLowerCase()}|${x.color.toLowerCase()}`)).size ===
              v.length,
          ),
      }),
    )
    .handler(async ({ input }) => {
      await db.update(products).set({ variants: input.variants }).where(eq(products.id, input.id));
      return true;
    }),
  collection: owner
    .input(
      z.object({
        id: id.optional(),
        name: short.min(1),
        slug,
        description: z.string().max(2500),
        image: z.union([image, z.literal("")]),
        published: z.boolean(),
      }),
    )
    .handler(async ({ input }) => {
      const { id: existing, ...data } = input;
      if (existing) await db.update(collections).set(data).where(eq(collections.id, existing));
      else await db.insert(collections).values({ id: crypto.randomUUID(), ...data });
      return true;
    }),
  deleteCollection: owner.input(z.object({ id })).handler(async ({ input }) => {
    await db.update(products).set({ collection: "" }).where(eq(products.collection, input.id));
    await db.delete(collections).where(eq(collections.id, input.id));
    return true;
  }),
  settings: owner
    .input(
      z.object({
        phone,
        whatsapp: phone,
        instagram: website,
        tiktok: website,
        facebook: website,
        email: z.union([z.literal(""), z.email()]),
        banner: z.string().max(200),
        seoTitle: z.string().min(1).max(120),
        seoDescription: z.string().min(1).max(280),
        currency: z.enum(["USD", "ZAR", "EUR", "GBP"]),
        samples: z.boolean(),
        analytics: z.boolean(),
        promoCode: short,
        promoTerms: z.string().max(250),
        lowStock: z.number().int().min(1).max(999),
      }),
    )
    .handler(async ({ input }) => {
      await db
        .insert(settings)
        .values({ id: "global", data: input })
        .onConflictDoUpdate({ target: settings.id, set: { data: input } });
      return true;
    }),
  removeSubscriber: owner.input(z.object({ email: z.email() })).handler(async ({ input }) => {
    await db.delete(subscribers).where(eq(subscribers.email, input.email));
    return true;
  }),
  order: owner
    .input(
      z.object({
        id: id.optional(),
        customer: short.min(1),
        contact: short,
        delivery: z.string().max(500),
        item: z.string().min(1).max(500),
        quantity: z.number().int().min(1).max(10000),
        total: money,
        status: z.enum(statuses),
      }),
    )
    .handler(async ({ input }) => {
      const { id: existing, ...data } = input;
      if (existing) await db.update(sales).set(data).where(eq(sales.id, existing));
      else await db.insert(sales).values({ id: crypto.randomUUID(), created: Date.now(), ...data });
      return true;
    }),
};
