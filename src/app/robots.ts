import type { MetadataRoute } from "next";
import { empresa } from "@/lib/empresa";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/operacoes/", "/login/"] },
    sitemap: empresa.url + "/sitemap.xml",
  };
}
