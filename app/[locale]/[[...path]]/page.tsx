import { Showcase, Room } from "@/components/Showcase";
import Inner from "@/components/Inner";
import { notFound, redirect } from "next/navigation";
import { links, merged, type Entry } from "@/copy";
import { db, site } from "@/server/db";
import { current } from "@/server/auth";
import { Hero } from "@/components/Hero";
import Header from "@/components/Header";
import { Calculator } from "@/components/Forms";
import Admin from "@/components/Admin";
import Portal from "@/components/Portal";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import { cache } from "react";
import { statuses } from "@/logic";
type Props = {
  params: Promise<{ locale: string; path?: string[] }>;
  searchParams: Promise<Record<string, string>>;
};
export const dynamic = "force-dynamic";
const content = cache(async () =>
  db.page.findMany({
    where: {
      OR: [{ published: true }, { kind: { in: ["services", "content"] } }],
    },
  }),
);
function published(kind: string, rows: Entry[], ur: boolean) {
  return merged(kind, rows)
    .filter((x) => x.published)
    .map((x) => ({
      ...x,
      title: (ur && x.titleUr) || x.title,
      body: (ur && x.bodyUr) || x.body,
    }));
}
export async function generateMetadata({ params }: Props) {
  const { locale, path = [] } = await params;
  const [key = "", slug] = path,
    ur = locale === "ur";
  if (locale === "admin" || ["client", "login"].includes(key))
    return { title: "MR Constructions | Portal", robots: { index: false } };
  const row = slug
    ? published(
        key === "projects" ? "portfolio" : "services",
        await content(),
        ur,
      ).find((x) => x.slug === slug)
    : undefined;
  const title =
    (row?.title || links.find((x) => x[0] === key)?.[ur ? 2 : 1] || "") +
    " | MR Constructions · Islamabad";
  const description =
    row?.body.slice(0, 160) ||
    (ur
      ? "اسلام آباد میں تعمیرات اور فن تعمیر"
      : "Construction, architecture and civil engineering in Islamabad, Pakistan.");
  const url = (l: string) => [site, l, ...path].join("/");
  return {
    title,
    description,
    alternates: {
      canonical: url(locale),
      languages: { en: url("en"), ur: url("ur") },
    },
    openGraph: { title, description, images: [site + "/villa.webp"] },
  };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale, path = [] } = await params;
  const query = await searchParams;
  const [key = "", slug] = path;
  const ur = locale === "ur",
    t = (a: string, b: string) => (ur ? b : a),
    base = "/" + locale;
  if (locale === "admin" || key === "client") {
    const user = await current();
    if (!user) redirect((ur ? "/ur" : "/en") + "/login");
    if (locale === "admin")
      return <Admin user={user} section={key} query={query} />;
    if (!["en", "ur"].includes(locale)) notFound();
    return <Portal user={user} path={path} ur={ur} />;
  }
  const link = links.find((x) => x[0] === key);
  if (
    !link ||
    !["en", "ur"].includes(locale) ||
    path.length > 2 ||
    (slug && !["services", "projects"].includes(key))
  )
    notFound();
  const rows = await content(),
    list = (kind: string) => published(kind, rows, ur);
  const services = list("services"),
    projects = list("portfolio"),
    pages = list("content"),
    setting = (s: string) => list("settings").find((x) => x.slug === s)?.title;
  const block = (s: string) => pages.find((x) => x.slug === s);
  const detail = (key === "services" ? services : projects).find(
    (x) => x.slug === slug,
  );
  if (slug && !detail) notFound();
  const hero = block("hero") || merged("content", [])[0],
    wa = setting("whatsapp"),
    address = setting("address"),
    office = [setting("phone"), setting("email"), address, setting("hours")]
      .filter(Boolean)
      .join(" · ");
  const quote = (
    <a className="btn" href={base + "/request-quote"}>
      {links[7][ur ? 2 : 1]}
      <ArrowUpRight />
    </a>
  );
  const image = (img: string, alt: string) => (
    <Image
      src={img ? "/api/files/" + img : "/villa.webp"}
      width={1200}
      height={700}
      unoptimized
      alt={alt}
    />
  );
  const intro = (s: string) => {
    const p = block(s);
    return (
      p && (
        <article key={s}>
          <h2>{p.title}</h2>
          <p>{p.body}</p>
        </article>
      )
    );
  };
  const portfolio = (items: Entry[]) => (
    <div className="cards">
      {items.length ? (
        items.map((x) => (
          <a href={base + "/projects/" + x.slug} key={x.slug}>
            {x.images && image(x.images.split(",")[0], x.title)}
            <h3>{x.title}</h3>
            {[x.category, x.location, x.status].filter(Boolean).join(" · ")}
          </a>
        ))
      ) : (
        <p>
          {t(
            "No published projects to display. Contact us to discuss a similar brief.",
            "فی الحال کوئی منصوبہ دستیاب نہیں۔ ہم سے رابطہ کریں۔",
          )}
        </p>
      )}
    </div>
  );
  const filtered = projects.filter(
    (x) =>
      (!query.category || query.category === x.category) &&
      (!query.status || query.status === x.status) &&
      [x.title, x.location, x.body]
        .join(" ")
        .toLowerCase()
        .includes(String(query.q || "").toLowerCase()),
  );
  const page = Math.max(1, Number(query.page) || 1);
  const pager = (n: number) =>
    "?" + new URLSearchParams({ ...query, page: String(n) });
  const names = services.map((x) => x.title);
  const profile = list("settings")
    .find((x) => x.slug === "profile")
    ?.images.split(",")[0];
  const heading = link[ur ? 2 : 1];
  const home = site + base;
  const crumbs = [{ name: links[0][ur ? 2 : 1], item: home }];
  if (key) crumbs.push({ name: heading, item: home + "/" + key });
  if (detail)
    crumbs.push({ name: detail.title, item: home + "/" + path.join("/") });
  const business = {
    "@type": "GeneralContractor",
    "@id": site + "/#organization",
    name: "MR Constructions",
    url: site,
    areaServed: "Islamabad, Pakistan",
  };
  const graph = [
    business,
    { "@type": "WebSite", url: home, inLanguage: locale, name: business.name },
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        ...c,
      })),
    },
    ...(key === "services" && detail
      ? [
          {
            "@type": "Service",
            name: detail.title,
            provider: { "@id": business["@id"] },
            areaServed: business.areaServed,
          },
        ]
      : []),
  ];
  const label = (n: number) => (
    <a href={base + "/" + links[n][0]}>{links[n][ur ? 2 : 1]} ↗</a>
  );
  return (
    <>
      <Header
        ur={ur}
        services={services.map((x) => [x.slug, x.title])}
        path={path.join("/")}
      />
      <main>
        {key !== "login" && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@graph": graph,
              }).replace(/</g, "\\u003c"),
            }}
          />
        )}
        {!key ? (
          <>
            {hero && (
              <Hero
                title={hero.title}
                body={hero.body}
                ur={ur}
                asset={hero.images.split(",")[0]}
              />
            )}
            <section id="intro" className="wrap dark statement">
              <div>01 / {links[1][ur ? 2 : 1]}</div>
              <h2>{block("about")?.title}</h2>
              <p>{block("about")?.body}</p>
              {label(1)}
            </section>
            <div id="services">
              <Showcase
                ur={ur}
                services={services.map((x) => [x.slug, x.title, x.body])}
              />
              <section className="service-directory">
                <div className="directory-cover">
                  <Image src="/studies/steps.webp" fill unoptimized alt="" />
                  <div>03 / {links[2][ur ? 2 : 1]}</div>
                  <h2>
                    {t(
                      "From plans to the finishing touches",
                      "منصوبے سے تکمیل تک",
                    )}
                  </h2>
                  {label(2)}
                </div>
                <div className="directory-links">
                  {services.map((x, i) => (
                    <a href={base + "/services/" + x.slug} key={x.slug}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {x.title}
                      <ArrowUpRight />
                    </a>
                  ))}
                </div>
              </section>
            </div>
            {projects.length > 0 && (
              <section className="wrap portfolio">
                <h2>{links[3][ur ? 2 : 1]}</h2>
                {portfolio(projects.slice(0, 3))}
                {label(3)}
              </section>
            )}
            {block("process-preview") && (
              <section className="wrap split process-preview">
                <div>
                  <small>04 / {links[4][ur ? 2 : 1]}</small>
                  <h2>{block("process-preview")?.title}</h2>
                </div>
                <div>
                  <p>{block("process-preview")?.body}</p>
                  <a href={base + "/our-process"}>
                    {t("Explore the process", "مراحل دیکھیں")} <ArrowUpRight />
                  </a>
                </div>
              </section>
            )}
            <Room ur={ur} />
            <section className="wrap split portals">
              <article>
                <h2>{links[5][ur ? 2 : 1]}</h2>
                <p>
                  {t(
                    "Use covered area and finish selections to plan a preliminary budget.",
                    "رقبے اور معیار کے مطابق ابتدائی بجٹ بنائیں۔",
                  )}
                </p>
                {label(5)}
              </article>
              <article>
                <h2>{links[8][ur ? 2 : 1]}</h2>
                <p>
                  {t(
                    "Follow milestones, view site photographs and download project documents.",
                    "پیش رفت، تصاویر اور دستاویزات دیکھیں۔",
                  )}
                </p>
                {label(8)}
              </article>
            </section>
            <section className="wrap quality-note">
              {intro("quality-and-safety")}
              {label(9)}
            </section>
          </>
        ) : (
          <div className={"inner inner-" + key}>
            <Inner
              route={key}
              heading={heading}
              ur={ur}
              services={services}
              pages={pages}
              detail={detail}
              office={office}
              address={address}
              profile={profile}
              projects={projects}
            >
              {detail && projects.some((x) => x !== detail) && (
                <section className="more">
                  <h2>{links[3][ur ? 2 : 1]}</h2>
                  {portfolio(
                    projects
                      .filter(
                        (x) =>
                          x !== detail &&
                          (!detail.category || x.category === detail.category),
                      )
                      .slice(0, 3),
                  )}
                </section>
              )}
              {!detail && key === "projects" && (
                <>
                  <form className="filters">
                    <input
                      name="q"
                      aria-label="Search"
                      placeholder={t("Search", "تلاش")}
                      defaultValue={query.q}
                    />
                    {["category", "status"].map((k) => (
                      <select
                        key={k}
                        name={k}
                        aria-label={k}
                        defaultValue={query[k]}
                      >
                        <option value="">
                          {k === "category"
                            ? t("All categories", "تمام اقسام")
                            : t("All statuses", "تمام حالات")}
                        </option>
                        {(k === "category"
                          ? [
                              ...new Set(
                                projects.map((x) => x.category).filter(Boolean),
                              ),
                            ]
                          : statuses.slice(0, 4)
                        ).map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    ))}
                    <button className="btn">{t("Filter", "تلاش")}</button>
                  </form>
                  {portfolio(filtered.slice((page - 1) * 9, page * 9))}
                  {page > 1 && <a href={pager(page - 1)}>←</a>}
                  {filtered.length > page * 9 && (
                    <a href={pager(page + 1)}>→</a>
                  )}
                </>
              )}
              {key === "cost-estimator" && (await estimator(ur, names))}
            </Inner>
          </div>
        )}
      </main>
      <footer className="wrap dark">
        <h2>
          {t(
            "Have a Vision? Let's Build It.",
            "اپنا منصوبہ ہمارے ساتھ بنائیں۔",
          )}
        </h2>
        <div className="actions">
          {quote}
          {label(6)}
        </div>
        <div className="foot">
          <div>
            <a href={base} className="logo" aria-label="MR Constructions" />
            <p>{office || "Islamabad, Pakistan"}</p>© {new Date().getFullYear()}{" "}
            MR Constructions
          </div>
          <div>
            {links.map(([k, a, b]) => (
              <a href={base + "/" + k} key={k}>
                {t(a, b)}
              </a>
            ))}
          </div>
          <div>
            {services.map((x) => (
              <a key={x.slug} href={base + "/services/" + x.slug}>
                {x.title}
              </a>
            ))}
            {label(8)}
            <a href={ur ? "/en" : "/ur"}>{ur ? "English" : "اردو"}</a>
          </div>
        </div>
        <div className="signature" dir="ltr">
          MR Constructions
        </div>
      </footer>
      {wa && /^\+?\d{9,15}$/.test(wa) && (
        <a
          aria-label="WhatsApp"
          className="wa"
          href={
            "https://wa.me/" +
            wa.replace("+", "") +
            "?text=" +
            encodeURIComponent("Inquiry · " + (detail?.title || heading))
          }
        >
          <MessageCircle />
        </a>
      )}
    </>
  );
}
async function estimator(ur: boolean, services: string[]) {
  const rates = await db.rate.findMany({
    where: { active: true, effective: { lte: new Date() } },
    orderBy: [{ effective: "desc" }, { created: "desc" }],
    distinct: ["label"],
  });
  if (!rates.length)
    return (
      <div className="estimate-guide">
        <p>
          {ur
            ? "مشاورت کے لیے یہ معلومات تیار رکھیں۔"
            : "For a site-specific estimate, have these details ready."}
        </p>
        <ul>
          {(ur
            ? [
                "مقام اور پلاٹ کا رقبہ",
                "تمام منزلوں کا تعمیر شدہ رقبہ",
                "مواد اور تکمیل کا معیار",
              ]
            : [
                "Site location and plot size",
                "Covered area across all floors",
                "Material and finish preferences",
              ]
          ).map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p>
          {ur
            ? "تصدیق شدہ نرخ دستیاب نہیں۔ مشاورت کے لیے رابطہ کریں۔"
            : "No approved rates are available. Request a consultation for a site-specific estimate."}
        </p>
        <a
          className="btn"
          href={ur ? "/ur/request-quote" : "/en/request-quote"}
        >
          {ur ? "کوٹیشن لیں" : "Request a Quote"}
          <ArrowUpRight />
        </a>
      </div>
    );
  return (
    <Calculator
      ur={ur}
      services={services}
      rates={rates.map((r) => ({
        id: r.id,
        label: r.label,
        low: String(r.low),
        high: String(r.high),
        interior: String(r.interior),
        design: String(r.design),
        marla: String(r.marla),
        contingency: String(r.contingency),
        effective: r.effective.toISOString().slice(0, 10),
        assumptions: r.assumptions,
      }))}
    />
  );
}
