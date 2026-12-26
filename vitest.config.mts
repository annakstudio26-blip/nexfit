import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import path from "node:path";
export default defineConfig(({ mode }) => ({ test: { env: loadEnv(mode, process.cwd(), ""), testTimeout: 20000, hookTimeout: 30000 }, resolve: { alias: { "@": path.resolve("src") } } }));
