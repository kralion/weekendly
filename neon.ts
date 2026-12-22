import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  dataApi: true,
  functions: {
    api: {
      name: "Weekendly API",
      source: "./functions/api.ts",
    },
  },
  buckets: {
    "weekendly-public": { access: "public_read" },
  },
});
