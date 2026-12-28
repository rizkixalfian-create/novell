import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NovelL — Modern Liquid Glass Novel Reader",
    short_name: "NovelL",
    description:
      "Platform baca novel modern dengan UI Liquid Glass, Dark & Light Mode, sinkronisasi library, dan sumber data nyata.",
    start_url: "/",
    display: "standalone",
    background_color: "#070b14",
    theme_color: "#0284c7",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
