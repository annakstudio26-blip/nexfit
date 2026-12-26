import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "NEXFIT", short_name: "NEXFIT", description: "Connect. Train. Transform.", start_url: "/home", display: "standalone", background_color: "#0B0B0B", theme_color: "#0B0B0B", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
