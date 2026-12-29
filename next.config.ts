import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "1";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // GitHub Pages project sites are served under /<repo>/.
  ...(isGitHubPages ? { basePath: "/sign" } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: isGitHubPages ? "/sign" : "",
  },
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
  },
};

export default nextConfig;
