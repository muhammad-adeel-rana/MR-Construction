import Work from "./Work";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowDown,
  MapPin,
  Download,
  LockKeyhole,
} from "lucide-react";
import { links, type Entry } from "@/copy";
import Gallery from "./Gallery";
import { Inquiry } from "./Forms";
import ProcessGallery from "./ProcessGallery";

const imagery: Record<string, string> = {
  "residential-construction": "courtyard",
  "commercial-construction": "offices",
  "construction-consultancy": "plans",
  "real-estate-development": "estate",
  "interior-design": "lounge",
  "architecture-and-design": "model",
  "civil-engineering": "frame",
  "turnkey-construction": "colonnade",
  contact: "studio",
  "request-quote": "drawing",
  login: "door",
  "cost-estimator": "budget",
  "quality-and-safety": "safety",
  "company-profile": "offices",
  terms: "plans",
  "privacy-policy": "model",
};
function study(slug: string, entry?: Entry) {
  const id = entry?.images.split(",")[0];
  return id
    ? "/api/files/" + id
    : "/studies/" + (imagery[slug] ?? "colonnade") + ".webp";
}
type Props = {
  route: string;
  heading: string;
  ur: boolean;
  services: Entry[];
  pages: Entry[];
  detail?: Entry;
  office: string;
  address?: string;
  profile?: string;
  projects: Entry[];
  children?: React.ReactNode;
};

function Collection({ services, ur }: { services: Entry[]; ur: boolean }) {
  return (
    <div className="collection">
      {services.map((s, i) => (
        <a key={s.slug} href={(ur ? "/ur" : "/en") + "/services/" + s.slug}>
          <figure>
            <Image
              src={study(s.slug, s)}
              fill
              alt=""
              unoptimized
              loading={i < 2 ? "eager" : "lazy"}
            />
            <figcaption>{String(i + 1).padStart(2, "0")}</figcaption>
          </figure>
          <div>
            <h2>{s.title}</h2>
            <ArrowUpRight />
          </div>
          <p>{s.body}</p>
        </a>
      ))}
    </div>
  );
}

export default function Inner({
  route,
  heading,
  ur,
  services,
  pages,
  detail,
  office,
  address,
  profile,
  projects,
  children,
}: Props) {
  const t = (a: string, b: string) => (ur ? b : a);
  const base = ur ? "/ur" : "/en";
  const block = (slug: string) => pages.find((x) => x.slug === slug);
  const action = (i: number) => (
    <a className="btn" href={base + "/" + links[i][0]}>
      {links[i][ur ? 2 : 1]}
      <ArrowUpRight />
    </a>
  );
  const crumbs = (
    <div className="trail">
      <a href={base}>{links[0][ur ? 2 : 1]}</a>
      <span>/</span>
      {detail ? (
        <>
          <a href={base + "/" + route}>{heading}</a>
          <span>/</span>
          {detail.title}
        </>
      ) : (
        heading
      )}
    </div>
  );
  const title = (line: string) => (
    <div className="spread">
      <div>
        {crumbs}
        <h1>{heading}</h1>
      </div>
      <p>{line}</p>
    </div>
  );
  const photo = (slug: string, entry?: Entry) => (
    <figure className="still">
      <Image src={study(slug, entry)} alt="" fill unoptimized priority />
    </figure>
  );
  const story = (key: string) => {
    const b = block(key);
    return (
      b && (
        <article key={key}>
          <h2>{b.title}</h2>
          <p>{b.body}</p>
        </article>
      )
    );
  };
  if (detail) {
    const service = route === "services";
    const pics = detail.images.split(",").filter(Boolean);
    return (
      <>
        <section className="duet">
          <div>
            {crumbs}
            <h1>{detail.title}</h1>
            {[detail.category, detail.location, detail.status].some(
              Boolean,
            ) && (
              <small>
                {[detail.category, detail.location, detail.status]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            )}
            <p>{detail.body}</p>
            {action(7)}
          </div>
          {service || pics.length ? (
            photo(detail.slug, detail)
          ) : (
            <div className="monogram" aria-hidden="true">
              MR
            </div>
          )}
        </section>
        {pics.length > 1 && (
          <Gallery
            ur={ur}
            photos={pics.slice(1).map((id) => ({ id, title: detail.title }))}
          />
        )}
        {service && (
          <section className="chapter">
            <small>{t("Getting started", "ابتدا")}</small>
            <h2>
              {t(
                "What should I bring to a consultation?",
                "مشاورت کے لیے کیا لائیں؟",
              )}
            </h2>
            <p>
              {t(
                "Share the site location, drawings if available, target dates and a budget range.",
                "مقام، نقشے، مطلوبہ مدت اور بجٹ بتائیں۔",
              )}
            </p>
            {action(4)}
          </section>
        )}
        {children}
        <section className="more">
          <div className="spread">
            <h2>{t("Related services", "متعلقہ خدمات")}</h2>
            {action(2)}
          </div>
          <Collection
            services={services.filter((x) => x !== detail).slice(0, 2)}
            ur={ur}
          />
        </section>
      </>
    );
  }
  if (route === "services")
    return (
      <>
        {title(
          t(
            "From the first site assessment to the final finish, choose the expertise your project needs.",
            "جگہ کے جائزے سے تکمیل تک، اپنے منصوبے کے لیے مطلوبہ خدمات منتخب کریں۔",
          ),
        )}
        <Collection services={services} ur={ur} />
      </>
    );
  if (route === "our-process")
    return (
      <>
        {title(
          t(
            "Follow the decisions behind a build, from the first conversation to the day you receive the keys.",
            "ابتدائی گفتگو سے چابیاں ملنے تک، تعمیر کے مراحل جانیے۔",
          ),
        )}
        <ProcessGallery ur={ur} />
      </>
    );
  if (route === "projects") {
    const featured = projects
      .filter((p) => p.images)
      .slice(0, 4)
      .map((p) => ({
        src: "/api/files/" + p.images.split(",")[0],
        title: p.title,
        category: p.category || heading,
        note: [p.location, p.status].filter(Boolean).join(" · "),
        url: base + "/projects/" + p.slug,
      }));
    return (
      <>
        <Work ur={ur} featured={featured} />
        <h2 className="project-heading">
          {t("Published projects", "شائع شدہ منصوبے")}
        </h2>
        {children}
      </>
    );
  }
  if (route === "about")
    return (
      <>
        <section className="about-cover">
          <Image
            src={study("about", block("about"))}
            alt=""
            fill
            priority
            unoptimized
          />
          <div>
            {crumbs}
            <h1>{t("About MR Constructions", "ایم آر کنسٹرکشنز کا تعارف")}</h1>
            <a href="#story">
              <ArrowDown />
              {t("Our approach", "ہمارا طریقہ")}
            </a>
          </div>
        </section>
        <div className="spread" id="story">
          <h2>{block("about")?.title}</h2>
          <p>{block("about")?.body}</p>
        </div>
        <div className="duet reverse">
          {photo("architecture-and-design")}
          <div>
            {[
              "history",
              "mission",
              "vision",
              "values",
              "founder",
              "team",
              "credentials",
              "quality-and-safety",
            ].map(story)}
            {action(4)}
          </div>
        </div>
      </>
    );
  if (["contact", "login", "request-quote", "cost-estimator"].includes(route)) {
    const contact = route === "contact",
      login = route === "login",
      calculator = route === "cost-estimator";
    const intro = contact
      ? t(
          "Tell us about your site, the space you need and when you hope to start.",
          "جگہ، ضروریات اور کام شروع کرنے کی متوقع تاریخ بتائیں۔",
        )
      : login
        ? t(
            "See your milestones, site photographs and project documents in one place.",
            "اپنے منصوبے کی پیش رفت، تصاویر اور دستاویزات ایک جگہ دیکھیں۔",
          )
        : calculator
          ? t(
              "Build a preliminary budget around your total covered area and choice of finishes.",
              "کل تعمیر شدہ رقبے اور معیار کے لحاظ سے ابتدائی بجٹ بنائیں۔",
            )
          : t(
              "Share a few details about your project so we can review the scope and prepare a quotation.",
              "کوٹیشن کے لیے اپنے منصوبے کی ضروری تفصیلات بتائیں۔",
            );
    return (
      <div className="workspace">
        <div className="cover-panel">
          {photo(route)}
          <div>
            {crumbs}
            <h1>{heading}</h1>
            <p>{intro}</p>
          </div>
          <div className="locality">
            {login ? <LockKeyhole /> : <MapPin />}
            {login
              ? t("Invitation only", "صرف دعوت پر")
              : t("Islamabad, Pakistan", "اسلام آباد، پاکستان")}
          </div>
        </div>
        <section className="paper">
          {contact && (
            <>
              <h2>{t("Get in touch", "رابطہ کریں")}</h2>
              {office && <p>{office}</p>}
              {address && (
                <a
                  href={
                    "https://maps.google.com/?q=" + encodeURIComponent(address)
                  }
                >
                  Google Maps ↗
                </a>
              )}
            </>
          )}
          {login && <h2>{t("Client access", "کلائنٹ لاگ ان")}</h2>}
          {calculator ? (
            <>
              <h2>{t("Plan your budget", "اپنا بجٹ بنائیں")}</h2>
              {children}
            </>
          ) : (
            <Inquiry
              kind={route === "request-quote" ? "quote" : route}
              services={services.map((x) => x.title)}
              ur={ur}
            />
          )}
        </section>
      </div>
    );
  }
  const legal = route === "terms" || route === "privacy-policy";
  const page = block(route);
  return (
    <section className="duet">
      <div>
        {crumbs}
        <h1>{legal ? page?.title || heading : heading}</h1>
        <p>{route === "company-profile" ? block("about")?.body : page?.body}</p>
        {route === "company-profile" && profile ? (
          <a className="btn" href={"/api/files/" + profile}>
            <Download />
            {t("Download profile", "پروفائل ڈاؤن لوڈ کریں")}
          </a>
        ) : (
          action(legal ? 6 : route === "company-profile" ? 2 : 4)
        )}
      </div>
      {photo(route, page)}
    </section>
  );
}
