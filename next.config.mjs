import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import("next").NextConfig} */
// `next build` and `next start` use their own folder. This keeps a running
// `next dev` server from losing its CSS when a build runs at the same time.
const nextConfig = {
  distDir: process.env.DOORSTEP_DIST_DIR === "build" ? ".next-build" : ".next",
  // Keep Next from treating a parent folder with another lockfile as the root.
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/landing.html" },
      ],
    };
  },
};

export default nextConfig;
