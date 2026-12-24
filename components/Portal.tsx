import Gallery from "@/components/Gallery";
import type { User } from "@prisma/client";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { logout, save } from "@/server/actions";
import { progress, projectScope } from "@/logic";
export default async function Portal({
  user,
  path,
  ur,
}: {
  user: User;
  path: string[];
  ur: boolean;
}) {
  if (user.role !== "CLIENT") notFound();
  const [, section = "dashboard", id, tab] = path;
  const t = (a: string, b: string) => (ur ? b : a);
  const base = ur ? "/ur/client/" : "/en/client/";
  const projects = await db.project.findMany({
    where: { ...projectScope(user), id },
    include: {
      milestones: { orderBy: { start: "asc" } },
      files: { orderBy: { created: "desc" } },
      events: { orderBy: { created: "desc" }, take: 50 },
    },
  });
  if (id && !projects.length) notFound();
  return (
    <main className="desk">
      <h1>{t("Client Portal", "کلائنٹ پورٹل")}</h1>
      <div className="actions">
        {["dashboard", "projects", "notifications", "profile"].map((x, i) => (
          <a key={x} href={base + x}>
            {t(x, ["ڈیش بورڈ", "منصوبے", "اطلاعات", "پروفائل"][i])}
          </a>
        ))}
        <form action={logout}>
          <button>{t("Sign out", "باہر جائیں")}</button>
        </form>
      </div>
      <h2>
        {t("Welcome", "خوش آمدید")} {user.name}
      </h2>
      {section === "profile" ? (
        <form className="panel" action={save}>
          <input type="hidden" name="section" value="profile" />
          {user.email}
          <label>
            {t("Name", "نام")}
            <input name="name" defaultValue={user.name} required />
          </label>
          <label>
            {t("Phone", "فون")}
            <input name="phone" defaultValue={user.phone} />
          </label>
          <button className="btn">{t("Save", "محفوظ کریں")}</button>
        </form>
      ) : projects.length ? (
        projects.map((p) => {
          const url = base + "projects/" + p.id;
          const value = progress(p.milestones);
          return (
            <article key={p.id} className="panel">
              <h3>
                <a href={url}>{p.name} ↗</a>
              </h3>
              {p.status} ·{" "}
              {value === null
                ? t("Awaiting weighted schedule", "شیڈول کا انتظار")
                : value + "%"}
              <div className="actions">
                {["timeline", "gallery", "documents"].map((x, i) => (
                  <a key={x} href={url + "/" + x}>
                    {t(x, ["مراحل", "تصاویر", "دستاویزات"][i])}
                  </a>
                ))}
              </div>
              {section !== "notifications" && (
                <>
                  {(!tab || tab === "timeline") &&
                    p.milestones.map((m) => (
                      <div key={m.id}>
                        <b>
                          {m.name} · {m.progress}%
                        </b>{" "}
                        <progress value={m.progress} max={100} />
                        <p>
                          {m.start} – {m.due} {m.completed} {m.notes}
                        </p>
                      </div>
                    ))}
                  {(!tab || tab === "gallery") && (
                    <Gallery
                      ur={ur}
                      photos={p.files
                        .filter((x) => x.mime.startsWith("image/"))
                        .map(({ id, title }) => ({ id, title }))}
                    />
                  )}
                  {p.files
                    .filter(
                      (f) =>
                        !tab ||
                        (f.mime.startsWith("image/")
                          ? tab === "gallery"
                          : tab === "documents"),
                    )
                    .map((f) => (
                      <p key={f.id}>
                        <a href={"/api/files/" + f.id}>
                          {f.created.toLocaleDateString(ur ? "ur-PK" : "en-PK")}{" "}
                          · {f.title} ↗
                        </a>
                      </p>
                    ))}
                </>
              )}
              {!tab &&
                p.events.map((e) => (
                  <p key={e.id}>
                    {e.created.toLocaleString(ur ? "ur-PK" : "en-PK")} ·{" "}
                    {e.text}
                  </p>
                ))}
            </article>
          );
        })
      ) : (
        <p>{t("No assigned projects.", "کوئی منصوبہ نہیں۔")}</p>
      )}
    </main>
  );
}
