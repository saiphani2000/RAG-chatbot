import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: [
          "/dashboard/",
          "/sign-in/",
          "/sign-up/",
          "/widget/",
          "/analytics/",
          "/api/",
        ],
      },
    ],
    sitemap: "https://www.supportcopilotai.com/sitemap.xml",
    host: "https://www.supportcopilotai.com",
  };
}
