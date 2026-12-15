import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Capsule Letter",
    short_name: "Capsule",
    description:
      "Write a letter to your future self and lock it until the day it is meant to be opened.",
    lang: "en",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#c2410c",
    categories: ["lifestyle", "productivity"],
    prefer_related_applications: false,
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "New letter",
        short_name: "New",
        url: "/letters/new",
      },
      {
        name: "New diary entry",
        short_name: "Diary",
        url: "/diary/new",
      },
      {
        name: "My letters",
        short_name: "Letters",
        url: "/letters",
      },
    ],
  };
}
