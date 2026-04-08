const DELHIVERY_EMAIL = process.env.DELHIVERY_EMAIL;
const DELHIVERY_PASSWORD = process.env.DELHIVERY_PASSWORD;

if (!DELHIVERY_EMAIL || !DELHIVERY_PASSWORD) {
  throw new Error("Shiprocket environment variables are not set");
}

// TODO: add helpers to authenticate and create shipments
