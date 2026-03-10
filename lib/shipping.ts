const SHIPROCKET_EMAIL = process.env.SHIPROCKET_EMAIL;
const SHIPROCKET_PASSWORD = process.env.SHIPROCKET_PASSWORD;

if (!SHIPROCKET_EMAIL || !SHIPROCKET_PASSWORD) {
  throw new Error("Shiprocket environment variables are not set");
}

// TODO: add helpers to authenticate and create shipments

