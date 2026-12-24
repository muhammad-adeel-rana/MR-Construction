"use server";
import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "./db";
import { allowed, current, consume, invite, hash, limit, mail } from "./auth";
import { upload } from "./storage";
import { privileged, projectScope, stages, statuses } from "@/logic";
import { Role } from "@prisma/client";
const email = z.email().max(200).toLowerCase();
const short = z.string().trim().min(1).max(200);
const phone = z
  .string()
  .regex(/^\+?[\d ()-]{7,24}$/)
  .refine((x) => x.replace(/\D/g, "").length >= 7);
const lead = z.object({
  kind: z.enum(["contact", "quote"]),
  name: short,
  email,
  phone,
  message: z.string().trim().min(3).max(4000),
  consent: z.literal("on"),
  website: z.literal(""),
  subject: short,
});
export async function submit(form: FormData) {
  const data = Object.fromEntries(form);
  if (
    !(await limit(
      data.kind === "login" ? (data.secret ? "session" : "signin") : "request",
    ))
  )
    return "limit";
  if (data.kind === "login") {
    if (data.secret) {
      if (!(await consume(z.string().max(100).parse(data.secret))))
        return "error";
      const user = await current();
      redirect(
        user?.role === "CLIENT"
          ? (data.locale === "ur" ? "/ur" : "/en") + "/client/dashboard"
          : "/admin",
      );
    }
    const parsed = email.safeParse(data.email);
    if (!parsed.success) return "error";
    if (await limit("mail", parsed.data)) await invite(parsed.data);
    return "sent";
  }
  const parsed = lead.safeParse(data);
  if (!parsed.success) return "error";
  const {
    kind,
    name,
    email: address,
    phone: number,
    message,
    subject,
  } = parsed.data;
  const fields = z.object({
    method: short,
    type: short,
    location: short,
    plot: short,
    area: z.string().max(30),
    floors: z.string().max(5),
    budget: short,
    start: z.string().max(30),
    extra: z.string().max(2000),
    estimate: z.string().max(4000),
  });
  const details = kind === "quote" ? fields.safeParse(data) : null;
  if (details && !details.success) return "error";
  let assetId;
  if (data.file instanceof File && data.file.size) {
    try {
      assetId = (await upload(data.file, "Quote image", false, undefined, true))
        .id;
    } catch {
      return "file";
    }
  }
  const row = await db.lead.create({
    data: {
      kind,
      name,
      email: address,
      phone: number,
      message,
      assetId,
      details: { subject, ...details?.data },
    },
  });
  await Promise.all([
    mail(process.env.ADMIN_EMAIL, "New " + kind, row.id),
    mail(
      address,
      "MR Constructions • Request received",
      "Reference " + row.id + ". This receipt is not a contract.",
    ),
  ]);
  return row.id;
}
export async function logout() {
  const c = await cookies();
  await db.session.deleteMany({
    where: { hash: hash(c.get("mrSession")?.value || "") },
  });
  c.delete("mrSession");
  redirect("/en/login");
}
export async function save(form: FormData) {
  const u = await current();
  const get = (k: string) =>
    z
      .string()
      .trim()
      .max(10000)
      .parse(form.get(k) ?? "");
  const req = (k: string) => short.parse(get(k));
  const number = (k: string, max = 1e9, min = 0) =>
    z.coerce.number().min(min).max(max).parse(req(k));
  const section = req("section"),
    id = get("id");
  if (!u || (section !== "profile" && !allowed(u.role, section)))
    throw Error("Forbidden");
  const actor = u.id;
  const audit = (action: string, entity: string) => ({ actor, action, entity });
  let notify = "",
    invitation = "";
  await db.$transaction(
    async (tx) => {
      let entity = id,
        action = section;
      if (section === "profile") {
        await tx.user.update({
          where: { id: actor },
          data: {
            name: req("name"),
            phone: get("phone") ? phone.parse(get("phone")) : "",
          },
        });
        entity = actor;
      } else if (section === "clients" || section === "users") {
        const role =
          section === "clients" ? Role.CLIENT : z.enum(Role).parse(req("role"));
        const active = !!get("active");
        if (id) {
          const old = await tx.user.findUniqueOrThrow({ where: { id } });
          if (id === actor || (section === "clients" && old.role !== "CLIENT"))
            throw Error("Forbidden");
          await tx.session.deleteMany({ where: { userId: id } });
          if (old.role !== role)
            await tx.assignment.deleteMany({ where: { userId: id } });
          await tx.user.update({
            where: { id },
            data: { active, role, name: get("name"), phone: get("phone") },
          });
          if (active && get("invite")) invitation = old.email;
        } else {
          invitation = email.parse(req("email"));
          entity = (
            await tx.user.create({
              data: {
                email: invitation,
                role,
                name: get("name"),
                phone: get("phone"),
              },
            })
          ).id;
        }
        action += " " + role + " " + (active ? "enabled" : "disabled");
      } else if (section === "projects" || section === "documents") {
        const op = req("op");
        if (op === "project") {
          if (!privileged(u.role)) throw Error("Forbidden");
          const data = {
            name: req("name"),
            status: z.enum(statuses).parse(req("status")),
          };
          entity = (
            id
              ? await tx.project.update({ where: { id }, data })
              : await tx.project.create({ data })
          ).id;
        } else {
          const projectId = req("projectId");
          await tx.project.findFirstOrThrow({
            where: { id: projectId, ...projectScope(u) },
          });
          entity = projectId;
          if (op === "assign" || op === "revoke") {
            if (!privileged(u.role)) throw Error("Forbidden");
            const userId = req("userId");
            await tx.user.findFirstOrThrow({
              where: {
                id: userId,
                role: { in: ["CLIENT", "PROJECT_MANAGER"] },
              },
            });
            if (op === "assign")
              await tx.assignment.upsert({
                where: { projectId_userId: { projectId, userId } },
                update: {},
                create: { userId, projectId },
              });
            else
              await tx.assignment.deleteMany({ where: { projectId, userId } });
            action += " " + userId;
          } else {
            notify = projectId;
            let text = req("name");
            if (op === "milestone") {
              const data = {
                projectId,
                name: text,
                notes: get("notes"),
                start: get("start"),
                due: get("due"),
                completed: get("completed"),
                weight: number("weight", 100, 1),
                progress: number("progress", 100),
              };
              if (
                !Number.isInteger(data.weight) ||
                !Number.isInteger(data.progress)
              )
                throw Error("Invalid progress");
              if (id)
                await tx.milestone.update({ where: { id, projectId }, data });
              else await tx.milestone.create({ data });
              text += " · " + data.progress + "%";
            } else if (op === "file") {
              await upload(form.get("file") as File, text, false, projectId);
            } else if (op === "remove") {
              await tx.asset.update({
                where: { id, projectId },
                data: { projectId: null },
              });
              text = "File withdrawn";
            } else if (op !== "update") throw Error("Invalid action");
            await tx.event.create({ data: { projectId, text } });
          }
        }
        action += " " + op;
      } else if (section === "media") {
        entity = (await upload(form.get("file") as File, req("name"), true)).id;
      } else if (section === "quotations" || section === "inquiries") {
        const status = z.enum(stages).parse(req("status"));
        await tx.lead.update({
          where: { id },
          data: {
            status,
            history: {
              create: {
                status,
                actor,
                owner: get("owner"),
                notes: get("notes"),
              },
            },
          },
        });
        action += " " + status;
      } else if (section === "estimator") {
        if (id)
          await tx.rate.update({
            where: { id },
            data: { active: !!get("active") },
          });
        else {
          const low = number("low", 1e9, 0.01);
          entity = (
            await tx.rate.create({
              data: {
                label: req("label"),
                low,
                high: number("high", 1e9, low),
                effective: z.coerce.date().parse(req("effective")),
                design: number("design"),
                interior: number("interior"),
                marla: number("marla", 9999, 0.01),
                contingency: number("contingency", 100),
                assumptions: req("assumptions"),
                active: !!get("active"),
              },
            })
          ).id;
        }
      } else {
        const kind = z
          .enum(["services", "content", "portfolio", "settings"])
          .parse(req("kind"));
        if (!allowed(u.role, kind)) throw Error("Forbidden");
        const slug = z
          .string()
          .regex(/^[a-z0-9-]{1,80}$/)
          .parse(req("slug"));
        const images = get("images")
          .split(/[,\s]+/)
          .filter(Boolean);
        for (const asset of images)
          await tx.asset.findFirstOrThrow({
            where: { id: asset, public: true },
          });
        const data = {
          title: req("title"),
          body: get("body"),
          titleUr: get("titleUr"),
          bodyUr: get("bodyUr"),
          category: get("category"),
          location: get("location"),
          images: images.join(","),
          status: get("status"),
          rank: number("rank"),
          published: !!get("published"),
        };
        entity = (
          await tx.page.upsert({
            where: { kind_slug: { kind, slug } },
            update: data,
            create: { kind, slug, ...data },
          })
        ).id;
        action = kind + (data.published ? " published" : " unpublished");
      }
      await tx.audit.create({ data: audit(action, entity) });
    },
    { timeout: 15000 },
  );
  if (invitation) await invite(invitation);
  if (notify && process.env.PROJECT_EMAIL === "true") {
    const users = await db.user.findMany({
      where: {
        active: true,
        role: "CLIENT",
        assignments: { some: { projectId: notify } },
      },
    });
    await Promise.all(
      users.map((x) =>
        mail(
          x.email,
          "MR Constructions",
          "A project update is available in your portal.",
        ),
      ),
    );
  }
  revalidatePath("/", "layout");
}
