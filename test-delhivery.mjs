// Verify fix: 10 piece cashew chocolates to 522003
// Expected: ~₹55 (matching Delhivery dashboard showing ₹41.56 + ₹10 markup)
// Run: node test-delhivery.mjs

const TOKEN      = "e674d7cd2bb6aec75bbb278bd70b24bdf9d30aa5";
const ORIGIN_PIN = "501510";
const BASE_URL   = "https://track.delhivery.com";
const MARKUP     = 10;

function getBoxDimensions(grams) {
  if (grams < 500) return { l: 12, b: 12, h: 12 };
  if (grams < 1000) return { l: 16, b: 16, h: 16 };
  return { l: 22, b: 28, h: 16 };
}

async function testRate(label, destPin, actualGrams) {
  const { l, b, h }    = getBoxDimensions(actualGrams);
  const volGrams        = Math.round((l * b * h) / 5);
  const chargeableGrams = Math.max(actualGrams, volGrams);  // no 500g floor

  const url = new URL(`${BASE_URL}/api/kinko/v1/invoice/charges/.json`);
  url.searchParams.set("md", "S");
  url.searchParams.set("ss", "Delivered");
  url.searchParams.set("d_pin", destPin);
  url.searchParams.set("o_pin", ORIGIN_PIN);
  url.searchParams.set("cgm", String(chargeableGrams));
  url.searchParams.set("pt", "Pre-paid");

  const res  = await fetch(url.toString(), { headers: { Authorization: `Token ${TOKEN}` } });
  const data = await res.json();
  const charges   = Array.isArray(data) ? data[0] : data;
  const raw       = Number(charges?.total_amount ?? 0);
  const fee       = Math.max(49, Math.ceil((raw + MARKUP) / 5) * 5);

  console.log(`\n${label}`);
  console.log(`  actual=${actualGrams}g  vol=${volGrams}g (${l}×${b}×${h}cm)  cgm=${chargeableGrams}g`);
  console.log(`  Delhivery raw: ₹${raw}  →  Our fee: ₹${fee}`);
}

// 10 pc cashew chocolates = 150g product + 100g packaging = 250g
await testRate("10pc Cashew Choc → 522003 (AP)", "522003", 250);
await testRate("10pc Cashew Choc → 500001 (Hyd)", "500001", 250);
await testRate("10pc Cashew Choc → 110001 (Delhi)", "110001", 250);
await testRate("500g sunnundalu → 522003", "522003", 600);   // 500g + 100g pkg
await testRate("1kg sunnundalu → 522003", "522003", 1100);   // 1kg + 100g pkg
