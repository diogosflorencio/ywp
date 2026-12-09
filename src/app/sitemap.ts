import type { MetadataRoute } from "next";
import { empresa, sistemas } from "@/lib/empresa";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: empresa.url + "/", changeFrequency: "monthly", priority: 1 },
    { url: empresa.url + "/sistemas/", changeFrequency: "monthly", priority: 0.8 },
    ...sistemas.map((s) => ({ url: `${empresa.url}/sistemas/${s.slug}/`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
