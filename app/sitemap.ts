import { site, db } from "@/server/db";
import { links, merged } from "@/copy";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const rows = await db.page.findMany();
  return ["en", "ur"].flatMap((l) =>
    [
      ...links.filter(([k]) => k !== "login").map(([k]) => k),
      ...["services", "portfolio"].flatMap((k) =>
        merged(k, rows)
          .filter((x) => x.published)
          .map((x) => (k === "portfolio" ? "projects" : k) + "/" + x.slug),
      ),
    ].map((x) => ({ url: site + "/" + l + (x ? "/" + x : "") })),
  );
}
