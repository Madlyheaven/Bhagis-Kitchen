// add-weights.mjs — adds weightGrams to all product data files
import { readFileSync, writeFileSync } from "fs";

function patch(filePath, replacements) {
  let src = readFileSync(filePath, "utf8");
  for (const [from, to] of replacements) {
    src = src.split(from).join(to);
  }
  writeFileSync(filePath, src);
  console.log(`✅ ${filePath}`);
}

// ── guilt-free-sweets.ts & non-veg-pickles.ts: weight = quantity label ──────
const gramReplacements = [
  [`{ quantity: "100g", price: `, `{ quantity: "100g",  price: `],  // normalise spacing
  [`{ quantity: "250g", price: `, `{ quantity: "250g",  price: `],
  [`{ quantity: "500g", price: `, `{ quantity: "500g",  price: `],
];

// We do per-file targeted replacements to avoid collisions
const sweetsFile = "data/products/guilt-free-sweets.ts";
let s = readFileSync(sweetsFile, "utf8");
s = s
  .replaceAll(`{ quantity: "250g", price: 249 }`, `{ quantity: "250g", price: 249, weightGrams: 250 }`)
  .replaceAll(`{ quantity: "500g", price: 489 }`, `{ quantity: "500g", price: 489, weightGrams: 500 }`)
  .replaceAll(`{ quantity: "1kg", price: 949 }`,  `{ quantity: "1kg",  price: 949,  weightGrams: 1000 }`)
  .replaceAll(`{ quantity: "250g", price: 469 }`, `{ quantity: "250g", price: 469, weightGrams: 250 }`)
  .replaceAll(`{ quantity: "500g", price: 909 }`, `{ quantity: "500g", price: 909, weightGrams: 500 }`)
  .replaceAll(`{ quantity: "1kg", price: 1799 }`, `{ quantity: "1kg",  price: 1799, weightGrams: 1000 }`);
// Generic fallback for any remaining un-annotated gram-labelled options
s = s
  .replace(/\{ quantity: "250g", price: (\d+) \}/g, `{ quantity: "250g", price: $1, weightGrams: 250 }`)
  .replace(/\{ quantity: "500g", price: (\d+) \}/g, `{ quantity: "500g", price: $1, weightGrams: 500 }`)
  .replace(/\{ quantity: "1kg",\s+price: (\d+) \}/g,`{ quantity: "1kg",  price: $1, weightGrams: 1000 }`)
  .replace(/\{ quantity: "1kg", price: (\d+) \}/g,  `{ quantity: "1kg",  price: $1, weightGrams: 1000 }`);
writeFileSync(sweetsFile, s);
console.log(`✅ guilt-free-sweets.ts`);

// ── dry-fruit-snacks.ts ─────────────────────────────────────────────────────
let d = readFileSync("data/products/dry-fruit-snacks.ts", "utf8");
d = d
  .replace(/\{ quantity: "200g", price: (\d+) \}/g, `{ quantity: "200g", price: $1, weightGrams: 200 }`)
  .replace(/\{ quantity: "400g", price: (\d+) \}/g, `{ quantity: "400g", price: $1, weightGrams: 400 }`)
  .replace(/\{ quantity: "800g", price: (\d+) \}/g, `{ quantity: "800g", price: $1, weightGrams: 800 }`);
writeFileSync("data/products/dry-fruit-snacks.ts", d);
console.log(`✅ dry-fruit-snacks.ts`);

// ── non-veg-pickles.ts ──────────────────────────────────────────────────────
let p = readFileSync("data/products/non-veg-pickles.ts", "utf8");
p = p
  .replace(/\{ quantity: "100g", price: (\d+) \}/g,  `{ quantity: "100g",  price: $1, weightGrams: 100 }`)
  .replace(/\{ quantity: "250g", price: (\d+) \}/g,  `{ quantity: "250g",  price: $1, weightGrams: 250 }`)
  .replace(/\{ quantity: "500g", price: (\d+) \}/g,  `{ quantity: "500g",  price: $1, weightGrams: 500 }`)
  .replace(/\{ quantity: "1kg", price: (\d+) \}/g,   `{ quantity: "1kg",   price: $1, weightGrams: 1000 }`);
writeFileSync("data/products/non-veg-pickles.ts", p);
console.log(`✅ non-veg-pickles.ts`);

// ── chocolates.ts ── piece-based weights ────────────────────────────────────
let c = readFileSync("data/products/chocolates.ts", "utf8");

// Standard 5-variety chocolates: 10pc=175g, 15pc=265g, 20pc=350g
// These all share the same weight per piece
c = c
  .replace(/\{ quantity: "10 Piece", price: (\d+) \}/g, `{ quantity: "10 Piece", price: $1, weightGrams: 175 }`)
  .replace(/\{ quantity: "15 Piece", price: (\d+) \}/g, `{ quantity: "15 Piece", price: $1, weightGrams: 265 }`)
  .replace(/\{ quantity: "20 Piece", price: (\d+) \}/g, `{ quantity: "20 Piece", price: $1, weightGrams: 350 }`);

// Dubai Kunafa Bar
c = c
  .replace(/\{ quantity: "1 Bar", price: (\d+) \}/g,   `{ quantity: "1 Bar",   price: $1, weightGrams: 350 }`)
  .replace(/\{ quantity: "2 Bars", price: (\d+) \}/g,  `{ quantity: "2 Bars",  price: $1, weightGrams: 700 }`);

// Kunafa Bites — 5pc=350g, 8pc=550g, 10pc=700g (override the generic 10pc above)
c = c.replaceAll(`{ quantity: "10 Piece", price: 389, weightGrams: 175 }`,
                  `{ quantity: "10 Piece", price: 389, weightGrams: 700 }`);
c = c.replaceAll(`{ quantity: "10 Piece", price: 549, weightGrams: 175 }`,
                  `{ quantity: "10 Piece", price: 549, weightGrams: 700 }`);
c = c
  .replace(/\{ quantity: "5 Piece", price: (\d+), weightGrams: \d+ \}/g,
           `{ quantity: "5 Piece",  price: $1, weightGrams: 350 }`)
  .replace(/\{ quantity: "5 Piece", price: (\d+) \}/g,
           `{ quantity: "5 Piece",  price: $1, weightGrams: 350 }`)
  .replace(/\{ quantity: "8 Piece", price: (\d+) \}/g,
           `{ quantity: "8 Piece",  price: $1, weightGrams: 550 }`);

// Desert Date Choclates: 5pc=150g, 8pc=250g, 10pc=300g
// The Desert Date entry uses prices 199/299/369 — override their 10 piece
c = c.replaceAll(`{ quantity: "10 Piece", price: 369, weightGrams: 175 }`,
                  `{ quantity: "10 Piece", price: 369, weightGrams: 300 }`);
// Fix 5pc and 8pc for Desert Date (already covered by generic, but Desert Date 5pc=150g, 8pc=250g)
c = c.replaceAll(`{ quantity: "5 Piece",  price: 199, weightGrams: 350 }`,
                  `{ quantity: "5 Piece",  price: 199, weightGrams: 150 }`);
c = c.replaceAll(`{ quantity: "8 Piece",  price: 299, weightGrams: 550 }`,
                  `{ quantity: "8 Piece",  price: 299, weightGrams: 250 }`);

writeFileSync("data/products/chocolates.ts", c);
console.log(`✅ chocolates.ts`);

console.log("\nAll done! Run: node verify-weights.mjs to inspect.");
