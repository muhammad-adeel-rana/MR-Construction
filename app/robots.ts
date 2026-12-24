import { site } from "@/server/db";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/admin", "/api/", "/en/client", "/ur/client"],
    },
    sitemap: site + "/sitemap.xml",
  };
}
