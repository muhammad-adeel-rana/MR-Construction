import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { z } from "zod";
const g = globalThis as typeof globalThis & { mr?: PrismaClient };
export const db = (g.mr ??= new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 }),
}));
export const site = z
  .url()
  .parse(process.env.SITE_URL || "http://localhost:3208");
export const local =
  process.env.LOCAL_ADAPTERS === "true" &&
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(site) &&
  !process.env.VERCEL;
