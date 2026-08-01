import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Disable incremental cache during build to prevent SQLite locking
  // errors when multiple workerd processes run simultaneously
  incrementalCache: "dummy",
});
