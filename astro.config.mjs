import { defineConfig, envField } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://latekvo.github.io",
  build: { inlineStylesheets: "always" },
  env: {
    schema: {
      // Lifts the GitHub API rate limit for the build-time stats.
      GITHUB_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      // "YYYY-MM": build the timeline as of that month instead of today.
      SITE_NOW: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),
    },
  },
});
