import { z } from "zod";
import { and, gte, lte } from "drizzle-orm";
import { base } from "../__core/app";
import { db } from "../database";
import { events } from "../database/schema";
import { readSettings } from "../lib/catalog";
import { owner } from "../middleware/owner";
const day = 86400000;
const tally = (values: string[]) =>
  Object.entries(
    values.reduce<Record<string, number>>((map, key) => {
      map[key] = (map[key] ?? 0) + 1;
      return map;
    }, Object.create(null)),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
export const traffic = {
  track: base
    .input(
      z.object({
        visitor: z.uuid(),
        session: z.uuid(),
        path: z
          .string()
          .max(135)
          .regex(/^\/(?:[a-z0-9/-])*$/),
        type: z.enum(["page", "product", "contact", "heartbeat"]),
        item: z
          .string()
          .max(120)
          .regex(/^[a-z0-9-]*$/),
        source: z.enum(["Direct", "Search", "Social", "Referral"]),
        device: z.enum(["Mobile", "Desktop"]),
      }),
    )
    .handler(async ({ input, context }) => {
      const h = context.headers;
      const ua = h.get("user-agent") ?? "";
      if (
        input.path.startsWith("/admin") ||
        h.get("dnt") === "1" ||
        h.get("sec-gpc") === "1" ||
        /bot|crawler|spider|headless/i.test(ua) ||
        !(await readSettings()).analytics
      )
        return true;
      const loc = h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? "";
      await db
        .insert(events)
        .values({
          ...input,
          id: crypto.randomUUID(),
          country: /^[A-Z]{2}$/.test(loc) && loc !== "XX" ? loc : "Unknown",
          created: Date.now(),
        });
      return true;
    }),
  report: owner
    .input(
      z
        .object({
          from: z.number().int().nonnegative(),
          to: z.number().int().nonnegative(),
          interval: z.enum(["day", "week", "month"]),
        })
        .refine(
          (i) => i.to >= i.from && i.to - i.from <= 367 * day,
          "Select a period of no more than one year",
        ),
    )
    .handler(async ({ input }) => {
      const rows = await db
        .select()
        .from(events)
        .where(and(gte(events.created, input.from), lte(events.created, input.to)));
      type Session = {
        min: number;
        max: number;
        n: number;
        vis: string;
        contact: boolean;
        source: string;
        device: string;
        country: string;
      };
      const sessions = new Map<string, Session>();
      const visitors = new Set<string>();
      const current = new Set<string>();
      const series = new Map<string, { views: number; contacts: number }>();
      const key = (stamp: number) => {
        const d = new Date(stamp);
        if (input.interval === "week") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
        if (input.interval === "month") d.setUTCDate(1);
        return d.toISOString().slice(0, 10);
      };
      for (let t = input.from; t <= input.to; t += day)
        series.set(key(t), { views: 0, contacts: 0 });
      series.set(key(input.to), series.get(key(input.to)) ?? { views: 0, contacts: 0 });
      let views = 0,
        contacts = 0;
      for (const r of rows) {
        const prev = sessions.get(r.session) ?? {
          min: r.created,
          max: r.created,
          n: 0,
          vis: r.visitor,
          contact: false,
          source: r.source,
          device: r.device,
          country: r.country,
        };
        prev.min = Math.min(prev.min, r.created);
        prev.max = Math.max(prev.max, r.created);
        const b = series.get(key(r.created));
        if (r.type === "page") {
          prev.n++;
          views++;
          if (b) b.views++;
        }
        if (r.type === "contact") {
          prev.contact = true;
          contacts++;
          if (b) b.contacts++;
        }
        visitors.add(r.visitor);
        if (r.created >= Date.now() - 300000) current.add(r.visitor);
        sessions.set(r.session, prev);
      }
      const s = [...sessions.values()];
      const active = s.filter((x) => x.n > 1 || x.max - x.min >= 10000 || x.contact).length;
      const rate = (n: number) => (s.length ? Math.round((n / s.length) * 1000) / 10 : 0);
      return {
        visitors: visitors.size,
        sessions: s.length,
        current: current.size,
        views,
        contacts,
        duration: s.length
          ? Math.round(s.reduce((t, x) => t + x.max - x.min, 0) / s.length / 1000)
          : 0,
        engagement: rate(active),
        bounce: rate(s.length - active),
        conversion: rate(s.filter((x) => x.contact).length),
        series: [...series].map(([date, d]) => ({ date, ...d })),
        pages: tally(rows.filter((r) => r.type === "page").map((r) => r.path)),
        products: tally(rows.filter((r) => r.type === "product").map((r) => r.item)),
        contactProducts: tally(
          rows.filter((r) => r.type === "contact" && r.item).map((r) => r.item),
        ),
        sources: tally(s.map((x) => x.source)),
        devices: tally(s.map((x) => x.device)),
        countries: tally(s.map((x) => x.country)),
      };
    }),
};
