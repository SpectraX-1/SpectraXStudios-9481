import { z } from "zod";
import { base } from "../__core/app";
import { db } from "../database";
import { subscribers } from "../database/schema";
import {
  demoCollections,
  demoProducts,
  listProducts,
  listCollections,
  readSettings,
} from "../lib/catalog";
export const catalog = {
  storefront: base.handler(async () => {
    const [site, live, groups] = await Promise.all([
      readSettings(),
      listProducts(),
      listCollections(),
    ]);
    const coll = [
      ...groups,
      ...(site.samples
        ? demoCollections.filter((d) => !groups.some((c) => c.slug === d.slug))
        : []),
    ];
    return {
      site,
      products: [
        ...live,
        ...(site.samples ? demoProducts.filter((d) => !live.some((p) => p.slug === d.slug)) : []),
      ].map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        category: p.category,
        collection: p.collection,
        tags: p.tags,
        price: p.price,
        sale: p.sale,
        images: p.images,
        variants: p.variants.map((v) => ({ size: v.size, color: v.color, available: v.stock > 0 })),
        featured: p.featured,
        fresh: p.fresh,
        limited: p.limited,
        sample: p.id.startsWith("demo-"),
      })),
      collections: coll.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        image: c.image,
      })),
    };
  }),
  subscribe: base
    .input(z.object({ email: z.email().max(254), consent: z.literal(true) }))
    .handler(async ({ input }) => {
      await db
        .insert(subscribers)
        .values({ email: input.email.toLowerCase(), created: Date.now() })
        .onConflictDoNothing();
      return { ok: true };
    }),
};
