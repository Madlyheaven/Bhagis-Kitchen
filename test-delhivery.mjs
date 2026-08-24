// Test which client name works with Delhivery v1 rate API
// Run: node test-delhivery.mjs

const TOKEN      = "e674d7cd2bb6aec75bbb278bd70b24bdf9d30aa5";
const ORIGIN_PIN = "501510";
const BASE_URL   = "https://track.delhivery.com";
const DEST_PIN   = "500001";
const CGM        = "819"; // 16×16×16 volumetric grams for 500g package

async function tryClient(clientName) {
  const url = new URL(`${BASE_URL}/api/kinko/v1/invoice/charges/.json`);
  url.searchParams.set("md",    "S");
  url.searchParams.set("ss",    "Delivered");
  url.searchParams.set("d_pin", DEST_PIN);
  url.searchParams.set("o_pin", ORIGIN_PIN);
  url.searchParams.set("cgm",   CGM);
  url.searchParams.set("pt",    "Pre-paid");
  url.searchParams.set("cl",    clientName);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Token ${TOKEN}`, "Accept": "application/json" }
  });

  const body = await res.text();
  const isJson = body.trim().startsWith("{") || body.trim().startsWith("[");

  console.log(`\ncl="${clientName}"  →  HTTP ${res.status}  isJson=${isJson}`);
  if (isJson) {
    const data = JSON.parse(body);
    const charges = Array.isArray(data) ? data[0] : data;
    const raw = Number(charges?.total_amount ?? charges?.freight_charge ?? charges?.total ?? 0);
    if (raw > 0) {
      console.log(`  ✅ SUCCESS — raw charge: ₹${raw}  fee: ₹${Math.max(49, Math.ceil((raw+15)/5)*5)}`);
      console.log("  Full:", JSON.stringify(data, null, 2));
    } else {
      console.log("  ⚠️  JSON but no charge:", JSON.stringify(data));
    }
  } else {
    console.log("  ❌ HTML response (wrong client name or bad auth)");
    console.log("  First 200 chars:", body.slice(0, 200));
  }
}

await tryClient("Bhagi's Kitchen");
await tryClient("Bhagis Kitchen");
await tryClient("Seeda Prasanna");
await tryClient("BhagisKitchen");
