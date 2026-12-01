import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Context } from "hono";
import { db } from "../database";
import { media as files, products, collections } from "../database/schema";
import { owner } from "../middleware/owner";
import { mediaValid } from "../lib/catalog";
const bucket = process.env.S3_BUCKET!;
const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});
const key = (id: string) => `studio/${id}`;
const get = (id: string) => new GetObjectCommand({ Bucket: bucket, Key: key(id) });
export const media = {
  prepare: owner
    .input(
      z.object({ name: z.string().min(1).max(240), size: z.number().int().min(1).max(4000000) }),
    )
    .handler(async ({ input }) => {
      const id = crypto.randomUUID() + ".webp";
      const put = await getSignedUrl(
        s3,
        new PutObjectCommand({
          Bucket: bucket,
          Key: key(id),
          ContentType: "image/webp",
          ContentLength: input.size,
        }),
        { expiresIn: 300, signableHeaders: new Set(["content-type", "content-length"]) },
      );
      await db.insert(files).values({ id, name: input.name, created: Date.now() });
      return { id, put };
    }),
  preview: owner
    .input(z.object({ ids: z.array(z.string().regex(mediaValid)).max(30) }))
    .handler(async ({ input }) =>
      Object.fromEntries(
        await Promise.all(
          input.ids.map(
            async (id) => [id, await getSignedUrl(s3, get(id), { expiresIn: 1800 })] as const,
          ),
        ),
      ),
    ),
};
export async function streamPublished(c: Context) {
  const id = c.req.param("id") ?? "";
  if (!mediaValid.test(id)) return c.notFound();
  const [p, g] = await Promise.all([
    db
      .select({ id: products.id })
      .from(products)
      .where(
        and(
          eq(products.status, "published"),
          sql`exists (select 1 from json_each(${products.images}) as image where json_extract(image.value, '$.ref') = ${id})`,
        ),
      )
      .limit(1),
    db
      .select({ id: collections.id })
      .from(collections)
      .where(and(eq(collections.published, true), eq(collections.image, id)))
      .limit(1),
  ]);
  if (!p.length && !g.length) return c.notFound();
  try {
    const f = await s3.send(get(id));
    if (!f.Body) return c.notFound();
    return new Response(f.Body.transformToWebStream(), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return c.notFound();
  }
}
