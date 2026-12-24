import "server-only";
import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { db, local, site } from "./db";
import { privileged } from "@/logic";
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("hex");
export async function limit(kind: string, identity = "") {
  const ip = (await headers()).get("x-real-ip") || "shared";
  const expires = new Date(Math.ceil((Date.now() + 1) / 600000) * 600000);
  const key = hash(kind + ip + identity + expires.getTime());
  const row = await db.limit.upsert({
    where: { key },
    update: { count: { increment: 1 } },
    create: { key, count: 1, expires },
  });
  return row.count <= 10;
}
export async function mail(
  to: string | undefined,
  subject: string,
  text: string,
) {
  if (!to) return false;
  try {
    if (local) {
      await mkdir(".local/mail", { recursive: true, mode: 0o700 });
      await writeFile(
        ".local/mail/" + token() + ".json",
        JSON.stringify({ to, subject, text }),
        { mode: 0o600 },
      );
      return true;
    }
    if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) throw Error();
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw Error();
    return true;
  } catch {
    console.error("Mail delivery failed");
    return false;
  }
}
export async function invite(email: string) {
  const u = await db.user.findUnique({ where: { email } });
  if (!u?.active) return;
  const secret = token();
  await db.session.create({
    data: {
      userId: u.id,
      hash: hash(secret),
      login: true,
      expires: new Date(Date.now() + 900000),
    },
  });
  await mail(
    email,
    "MR Constructions • Sign in",
    site + "/en/login#" + secret + "\nSingle use. Expires in 15 minutes.",
  );
}
export async function consume(secret: string) {
  const session = await db.session.findUnique({
    where: { hash: hash(secret) },
    include: { user: true },
  });
  if (!session?.login || !session.user.active) return false;
  const value = token();
  const ok = await db.$transaction(async (tx) => {
    if (
      !(
        await tx.session.deleteMany({
          where: { hash: session.hash, expires: { gt: new Date() } },
        })
      ).count
    )
      return false;
    await tx.session.create({
      data: {
        hash: hash(value),
        login: false,
        userId: session.userId,
        expires: new Date(Date.now() + 28800000),
      },
    });
    return true;
  });
  if (ok)
    (await cookies()).set("mrSession", value, {
      httpOnly: true,
      sameSite: "lax",
      secure: !local,
      path: "/",
      maxAge: 28800,
    });
  return ok;
}
export async function current() {
  const value = (await cookies()).get("mrSession")?.value;
  if (!value) return;
  const s = await db.session.findUnique({
    where: { hash: hash(value) },
    include: { user: true },
  });
  if (s && !s.login && s.expires > new Date() && s.user.active) return s.user;
}
export function allowed(role: string, section: string) {
  if (section === "users") return role === "SUPER_ADMIN";
  return (
    privileged(role) ||
    (role === "PROJECT_MANAGER" &&
      ["projects", "documents"].includes(section)) ||
    (role === "CONTENT_EDITOR" &&
      ["services", "content", "translations", "media", "portfolio"].includes(
        section,
      ))
  );
}
