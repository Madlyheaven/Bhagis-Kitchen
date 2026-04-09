const fs = require('fs');
function addTags(file, isChocolate = false) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/storageInformation:\s*(".*"|`.*`)/g, (match) => match + ',\n    tags: ["kids"]');
  if (isChocolate) {
    content = content.replace(/(name:\s*["']Dubai Kunafa Chocolate["'],[\s\S]*?)tags:\s*\["kids"\]/g, '$1isTrending: true,\n    tags: ["kids"]');
    content = content.replace(/(name:\s*["']Kunafa Bites["'],[\s\S]*?)tags:\s*\["kids"\]/g, '$1isTrending: true,\n    tags: ["kids"]');
  }
  fs.writeFileSync(file, content);
}

// Chocolates
addTags('C:/MyApp/Bhagis-Kitchen-FE/data/products/chocolates.ts', true);

// Other products to add tags to
const guiltFree = 'C:/MyApp/Bhagis-Kitchen-FE/data/products/guilt-free-sweets.ts';
let gfContent = fs.readFileSync(guiltFree, 'utf8');
const gfProducts = ["Sunnundalu", "Dry Fruit Laddu", "Dry Fruits Chikki", "Ragi Dry Fruit Laddu"];
for (const p of gfProducts) {
    const rx = new RegExp(`(name:\\s*["']${p}["'],[\\s\\S]*?storageInformation:\\s*(?:".*"|\`.\*\`))`, 'g');
    gfContent = gfContent.replace(rx, '$1,\n    tags: ["kids"]');
}
fs.writeFileSync(guiltFree, gfContent);

const malts = 'C:/MyApp/Bhagis-Kitchen-FE/data/products/malts-and-mixes.ts';
let maltContent = fs.readFileSync(malts, 'utf8');
const maltProducts = ["ABC Power Malt \\(Apple, Beetroot & Carrot\\)", "Healthy Weight Gain Porridge Mix"];
for (const p of maltProducts) {
    const rx = new RegExp(`(name:\\s*["']${p}["'],[\\s\\S]*?storageInformation:\\s*(?:".*"|\`.\*\`))`, 'g');
    maltContent = maltContent.replace(rx, '$1,\n    tags: ["kids"]');
}
fs.writeFileSync(malts, maltContent);

console.log("Done");
