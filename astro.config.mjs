import { defineConfig, envField } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://latekvo.github.io",
  env: {
    schema: {
      // Optional: lifts the GitHub API rate limit for the build-time stats.
      GITHUB_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
    },
  },
});
