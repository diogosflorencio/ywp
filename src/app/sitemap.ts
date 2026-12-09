import type { MetadataRoute } from "next";
import { empresa } from "@/lib/empresa";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: empresa.url + "/", changeFrequency: "monthly", priority: 1 }];
}
