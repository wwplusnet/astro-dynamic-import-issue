// @ts-check
import node from "@astrojs/node";
import dynamicImport from "astro-dynamic-import";
import global from "astro-global";
import { defineConfig } from "astro/config";
import { loadEnv } from "payload/node";

loadEnv();

export default defineConfig({
  output: "server",
  build: {
    // Never inline component/page CSS into <style> tags
    inlineStylesheets: "never", // Astro v5+
  },
  prefetch: false,
  scopedStyleStrategy: "class",
  adapter: node({
    mode: "standalone",
    experimentalDisableStreaming: true,
  }),
  vite: {
    build: {
      // Don’t inline small files as data: URLs (CSS/JS/images/fonts/SVG)
      assetsInlineLimit: 0,
    },
    plugins: [],
  },

  server: {
    host: "0.0.0.0",
    port: 4321,
  },

  experimental: {},

  integrations: [global(), dynamicImport()],
});
