import Link from "next/link";
import { db } from "@/server/db";
import { allowed } from "@/server/auth";
import { save, logout } from "@/server/actions";
import { privileged, projectScope, stages, statuses } from "@/logic";
import { merged, type Entry } from "@/copy";
import { Role, type User, type Milestone } from "@prisma/client";
import { notFound } from "next/navigation";
const sections = [
  "projects",
  "portfolio",
  "services",
  "clients",
  "inquiries",
  "quotations",
  "estimator",
  "media",
  "documents",
  "content",
  "translations",
  "users",
  "settings",
  "audit-logs",
];
type Query = Record<string, string>;
function field(
  name: string,
  value: unknown = "",
  label = name,
  type = "text",
  required = false,
) {
  return (
    <label key={name}>
      {label}
      {type === "long" ? (
        <textarea
          name={name}
          defaultValue={String(value)}
          required={required}
        />
      ) : type === "checkbox" ? (
        <input type={type} name={name} defaultChecked={!!value} />
      ) : (
        <input
          type={type}
          name={name}
          defaultValue={type === "file" ? undefined : String(value)}
          step={type === "number" ? "0.01" : undefined}
          required={required}
        />
      )}
    </label>
  );
}
function select(name: string, options: readonly string[], value?: string) {
  return (
    <label>
      {name}
      <select name={name} defaultValue={value}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function form(
  section: string,
  fields: React.ReactNode,
  hidden: Record<string, string> = {},
  button = "Save",
) {
  return (
    <form action={save}>
      <input type="hidden" name="section" value={section} />
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {fields}
      <button className="btn">{button}</button>
    </form>
  );
}
export default async function Admin({
  user,
  section: s,
  query: q,
}: {
  user: User;
  section: string;
  query: Query;
}) {
  if (
    user.role === "CLIENT" ||
    (s && (!sections.includes(s) || !allowed(user.role, s)))
  )
    notFound();
  return (
    <main className="desk">
      <Link href="/en">MR Constructions ↗</Link>
      <h1>{s || "Dashboard"}</h1>
      <div className="actions">
        <Link href="/admin">Overview</Link>
        {sections
          .filter((x) => allowed(user.role, x))
          .map((x) => (
            <a href={"/admin/" + x} key={x}>
              {x}
            </a>
          ))}
        <form action={logout}>
          <button>Sign out</button>
        </form>
      </div>
      {await body(s, user, q)}
    </main>
  );
}
async function body(s: string, user: User, q: Query): Promise<React.ReactNode> {
  const admin = privileged(user.role);
  if (!s)
    return admin ? (
      <>
        <div className="cards">
          {Object.entries({
            Projects: await db.project.count(),
            Active: await db.project.count({
              where: { status: "In progress" },
            }),
            Completed: await db.project.count({
              where: { status: "Completed" },
            }),
            Clients: await db.user.count({ where: { role: "CLIENT" } }),
            Inquiries: await db.lead.count({
              where: { kind: "contact", status: "New" },
            }),
            Pending: await db.lead.count({
              where: { kind: "quote", status: { in: ["New", "Under review"] } },
            }),
          }).map(([k, v]) => (
            <h3 key={k}>
              {k} · {v}
            </h3>
          ))}
        </div>
        {(
          await db.event.findMany({ take: 5, orderBy: { created: "desc" } })
        ).map((x) => (
          <p key={x.id}>{x.text}</p>
        ))}
        {await body("audit-logs", user, q)}
      </>
    ) : (
      <p>
        {user.email} · {user.role}
      </p>
    );
  if (s === "audit-logs")
    return (
      await db.audit.findMany({ orderBy: { created: "desc" }, take: 100 })
    ).map((x) => (
      <p key={x.id}>
        {x.created.toISOString()} · {x.actor} · {x.action} · {x.entity}
      </p>
    ));
  if (["clients", "users"].includes(s)) {
    const users = await db.user.findMany({
      where: {
        role: s === "clients" ? "CLIENT" : undefined,
        id: { not: user.id },
      },
    });
    return [undefined, ...users].map((u) => (
      <details key={u?.id || "new"}>
        <summary>
          {u
            ? u.email + " · " + u.role + (u.active ? "" : " · Disabled")
            : "Invite account"}
        </summary>
        {form(
          s,
          <>
            {!u && field("email", "", "Email", "email", true)}
            {field("name", u?.name)}
            {field("phone", u?.phone)}
            {s === "users" &&
              select("role", Object.values(Role), u?.role || "CLIENT")}
            {field("active", u?.active ?? true, "Active", "checkbox")}
            {u && field("invite", false, "Send new link", "checkbox")}
          </>,
          { id: u?.id || "" },
          u ? "Save and revoke sessions" : "Invite",
        )}
      </details>
    ));
  }
  if (["projects", "documents"].includes(s)) {
    const projects = await db.project.findMany({
      where: projectScope(user),
      include: {
        assignments: { include: { user: true } },
        milestones: true,
        files: true,
        events: { take: 5, orderBy: { created: "desc" } },
      },
    });
    const users = admin
      ? await db.user.findMany({
          where: { role: { in: ["CLIENT", "PROJECT_MANAGER"] } },
        })
      : [];
    return (
      <>
        {admin &&
          form(
            s,
            <>
              {field("name", "", "Internal project name", "text", true)}
              {select("status", statuses)}
            </>,
            { op: "project" },
            "Create project",
          )}
        {projects.map((p) => {
          const projectId = p.id;
          return (
            <details key={projectId}>
              <summary>
                {p.name} · {p.status}
              </summary>
              {admin && (
                <>
                  {form(
                    s,
                    <>
                      {field("name", p.name)}
                      {select("status", statuses, p.status)}
                    </>,
                    { op: "project", id: p.id },
                  )}
                  <h3>Access</h3>
                  {p.assignments.map((a) => (
                    <div key={a.userId}>
                      {form(
                        s,
                        a.user.email,
                        { projectId, userId: a.userId, op: "revoke" },
                        "Revoke",
                      )}
                    </div>
                  ))}
                  {users.length > 0 &&
                    form(
                      s,
                      <label>
                        Account
                        <select name="userId">
                          {users.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.email} · {x.role}
                            </option>
                          ))}
                        </select>
                      </label>,
                      { projectId, op: "assign" },
                      "Assign",
                    )}
                </>
              )}
              <h3>Milestones</h3>
              <p>Weights must total 100 to show overall progress.</p>
              {[...p.milestones, undefined].map((m: Milestone | undefined) => (
                <details key={m?.id || "new"}>
                  <summary>
                    {m ? m.name + " · " + m.progress + "%" : "Add milestone"}
                  </summary>
                  {form(
                    s,
                    <>
                      {field("name", m?.name, "Name", "text", true)}
                      {field("notes", m?.notes, "Client notes", "long")}
                      {(["start", "due", "completed"] as const).map((k) =>
                        field(k, m?.[k], k, "date"),
                      )}
                      {field("weight", m?.weight, "Weight %", "number", true)}
                      {field(
                        "progress",
                        m?.progress ?? 0,
                        "Progress %",
                        "number",
                        true,
                      )}
                    </>,
                    { projectId, id: m?.id || "", op: "milestone" },
                    "Publish milestone",
                  )}
                </details>
              ))}
              {form(
                s,
                field("name", "", "Update", "text", true),
                { projectId, op: "update" },
                "Publish update",
              )}
              {p.events.map((x) => (
                <p key={x.id}>{x.text}</p>
              ))}
              {form(
                s,
                <>
                  {field("name", "", "Client-visible title", "text", true)}
                  {field(
                    "file",
                    "",
                    "Approved image or scanned PDF · 3 MB",
                    "file",
                    true,
                  )}
                </>,
                { projectId, op: "file" },
                "Share with assigned clients",
              )}
              {p.files.map((f) => (
                <div key={f.id}>
                  {form(
                    s,
                    <a href={"/api/files/" + f.id}>{f.title}</a>,
                    { id: f.id, projectId, op: "remove" },
                    "Withdraw",
                  )}
                </div>
              ))}
            </details>
          );
        })}
      </>
    );
  }
  if (["inquiries", "quotations"].includes(s)) {
    const leads = await db.lead.findMany({
      where: {
        kind: s === "inquiries" ? "contact" : "quote",
        status: q.status || undefined,
        OR: ["email", "name", "id", "message"].map((k) => ({
          [k]: { contains: String(q.search || ""), mode: "insensitive" },
        })),
      },
      include: { history: { orderBy: { created: "desc" } } },
      orderBy: { created: "desc" },
    });
    return (
      <>
        <a
          href={"/api/export?kind=" + (s === "inquiries" ? "contact" : "quote")}
        >
          Export all as JSON
        </a>
        <form>
          {field("search", q.search)}
          {select("status", ["", ...stages], q.status)}
          <button className="btn">Filter</button>
        </form>
        {leads.map((l) => (
          <details key={l.id}>
            <summary>
              {l.name} · {l.status} · {l.id}
            </summary>
            {l.email} · {l.phone}
            <p>{l.message}</p>
            <pre>{JSON.stringify(l.details, null, 2)}</pre>
            {l.assetId && <a href={"/api/files/" + l.assetId}>Attachment</a>}
            {l.history.map((x) => (
              <p key={x.id}>
                {x.created.toISOString()} · {x.actor} · {x.status} · {x.owner} ·{" "}
                {x.notes}
              </p>
            ))}
            {form(
              s,
              <>
                {select("status", stages, l.status)}
                {field("owner", l.history[0]?.owner)}
                {field("notes", "", "Internal notes", "long")}
              </>,
              { id: l.id },
            )}
          </details>
        ))}
      </>
    );
  }
  if (s === "estimator")
    return (
      <>
        {form(
          s,
          <>
            {field(
              "label",
              "",
              "Scope / material / finish / locality",
              "text",
              true,
            )}
            {field("effective", "", "Effective date", "date", true)}
            {["low", "high", "design", "interior", "marla", "contingency"].map(
              (k) =>
                field(
                  k,
                  "",
                  k +
                    (k === "marla"
                      ? " (ft²)"
                      : k === "contingency"
                        ? " %"
                        : " PKR/ft²"),
                  "number",
                  true,
                ),
            )}
            {field("assumptions", "", "Assumptions & exclusions", "text", true)}
            {field("active", false, "Approved", "checkbox")}
          </>,
          {},
          "Create version",
        )}
        {(await db.rate.findMany({ orderBy: { created: "desc" } })).map((r) => (
          <details key={r.id}>
            <summary>
              {r.label} · {r.effective.toISOString()} · {String(r.low)} –{" "}
              {String(r.high)}
            </summary>
            <pre>{JSON.stringify(r, null, 2)}</pre>
            {form(s, field("active", r.active, "Approved", "checkbox"), {
              id: r.id,
            })}
          </details>
        ))}
      </>
    );
  if (s === "media")
    return (
      <>
        {form(
          s,
          <>
            {field("name", "", "Alt text", "text", true)}
            {field(
              "file",
              "",
              "Public image or scanned PDF · 3 MB",
              "file",
              true,
            )}
          </>,
          {},
          "Publish public file",
        )}
        {(await db.asset.findMany({ where: { public: true } })).map((f) => (
          <p key={f.id}>
            <a href={"/api/files/" + f.id}>{f.title} ↗</a> · {f.id} · {f.bytes}{" "}
            bytes
          </p>
        ))}
      </>
    );
  const rows = await db.page.findMany({
    where: s === "translations" ? { kind: { not: "settings" } } : { kind: s },
  });
  const entries =
    s === "translations"
      ? ["content", "services", "portfolio"].flatMap((k) => merged(k, rows))
      : merged(s, rows);
  return (
    <>
      <p>
        {s === "settings"
          ? "Use the slug phone, email, hours, address or whatsapp and put its value in Title. For profile use a public PDF ID."
          : "Use a unique lowercase slug. Editing an existing slug replaces that entry. Unpublished entries are hidden. Rank 0 appears first."}
      </p>
      {[undefined, ...entries].map((p: Entry | undefined) => (
        <details key={p?.kind + ":" + p?.slug}>
          <summary>
            {p
              ? p.title + " · " + p.slug + (p.published ? "" : " · Draft")
              : "New entry"}
          </summary>
          {form(
            s,
            <>
              {!p && field("slug", "", "Slug", "text", true)}
              {field("title", p?.title, "Title", "text", true)}
              {field("titleUr", p?.titleUr)}
              {field("body", p?.body, "Body", "long")}
              {field("bodyUr", p?.bodyUr, "Urdu", "long")}
              {field("category", p?.category)}
              {field("location", p?.location)}
              {select("status", ["", ...statuses.slice(0, 4)], p?.status)}
              {field("images", p?.images, "Public media IDs, comma separated")}
              {field("rank", p?.rank ?? 0, "Rank", "number")}
              {field("published", p?.published ?? false, "Publish", "checkbox")}
            </>,
            {
              kind: p?.kind || (s === "translations" ? "content" : s),
              ...(p ? { slug: p.slug } : {}),
            },
          )}
        </details>
      ))}
    </>
  );
}
