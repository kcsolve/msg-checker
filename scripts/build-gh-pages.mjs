import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const backupDir = path.join(root, ".api-backup-for-export");
const outDir = path.join(root, "out");

let movedApi = false;

try {
  if (fs.existsSync(backupDir)) {
    fs.rmSync(backupDir, { recursive: true, force: true });
  }
  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, backupDir);
    movedApi = true;
  }

  execSync("npm run build", {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      PATH: `/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:${process.env.PATH || ""}`,
      GITHUB_PAGES: "true",
      NEXT_PUBLIC_STATIC_EXPORT: "true",
    },
  });

  // Write GitHub Pages manifest with explicit absolute start_url, scope, and PNG icons
  // (Critical for iOS Safari "Add to Home Screen" standalone PWA mode)
  const ghManifest = {
    id: "/msg-checker/",
    name: "MSG Checker — Natural English",
    short_name: "MSG Checker",
    description:
      "Write clear, natural English from English, Chinese, or mixed Cantonese drafts — with role-aware tone switching and micro-lessons.",
    start_url: "/msg-checker/",
    scope: "/msg-checker/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F7F8",
    theme_color: "#0F766E",
    icons: [
      {
        src: "/msg-checker/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/msg-checker/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };

  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(ghManifest, null, 2)
  );
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
  console.log("Static GitHub Pages export ready in ./out");
} finally {
  if (movedApi && fs.existsSync(backupDir)) {
    fs.renameSync(backupDir, apiDir);
  }
}
