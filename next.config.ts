import path from "path";
import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
  ...(isGitHubPages
    ? {
        output: "export",
        trailingSlash: true,
        basePath: "/msg-checker",
        assetPrefix: "/msg-checker/",
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
