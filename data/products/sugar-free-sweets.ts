export type ProductContentEntry = {
  name: string;
  category: string;
  priceOptions: Array<{
    quantity: string;
    price: number;
    /** Total value when the included items are purchased separately. */
    originalPrice?: number;
    /** Net product weight in grams (excluding packaging). Shown as approx. weight on product page. Used for shipping calculation. */
    weightGrams?: number;
  }>;
  description: string;
  /** Structured assortment or combo contents shown on the product page. */
  bundleContents?: string[];
  /** Product gallery images shown in the swipeable detail-page card. */
  images?: string[];
  healthBenefits?: string[];
  howToUse: string[];
  ingredients: string[];
  storageInformation: string;
  reviews?: { user: string; rating: number; text: string }[];
  isTrending?: boolean;
  tags?: string[];
};

export const sugarFreeSweets: ProductContentEntry[] = [
  {
    name: "Sunnundalu",
    category: "Sugar Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 249, weightGrams: 250 },
      { quantity: "500g", price: 489, weightGrams: 500 },
      { quantity: "1kg", price: 949, weightGrams: 1000 },
    ],
    description:
      "Sunnundalu is a traditional homemade sweet made with black gram powder, organic jaggery powder, and Buffalo Ghee. It has a rich, earthy taste and a comforting texture that makes it both satisfying and nourishing. This classic sweet is a simple way to enjoy timeless ingredients in a wholesome everyday treat.",
    healthBenefits: [
      "Supports steady energy with the wholesome combination of black gram and jaggery.",
      "Provides plant-based protein from black gram powder.",
      "Includes jaggery for a more traditional sweetening option.",
      "Buffalo Ghee adds richness and makes the laddu more satisfying.",
      "A homestyle sweet made with familiar pantry ingredients.",
    ],
    howToUse: [
      "Enjoy 1 to 2 laddus as a mid-morning or evening snack.",
      "Pairs well with warm milk, tea, or coffee.",
      "Can be served as a traditional after-meal sweet.",
    ],
    ingredients: [
      "Black Gram Powder",
      "Organic Jaggery Powder",
      "Buffalo Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place away from moisture. Refrigerate during hot weather to retain freshness and texture.",
    tags: ["kids"],
  },
  {
    name: "Ragi Dry Fruit Laddu",
    category: "Sugar Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 249, weightGrams: 250 },
      { quantity: "500g", price: 489, weightGrams: 500 },
      { quantity: "1kg", price: 949, weightGrams: 1000 },
    ],
    description:
      "Ragi Dry Fruit Laddu brings together ragi flour, organic jaggery, cashew, badam, ilachi powder, and Buffalo Ghee in a rich and flavorful sweet. It offers a nutty taste, gentle sweetness, and a pleasant cardamom aroma. This laddu is ideal for those who enjoy traditional sweets with the added richness of dry fruits.",
    healthBenefits: [
      "Ragi adds wholesome grain-based nourishment to the laddu.",
      "Cashew and badam contribute nut-based richness and texture.",
      "Organic jaggery offers a traditional alternative to refined sweetness.",
      "Cardamom gives a naturally aromatic finish.",
      "A satisfying snack that can help curb sweet cravings.",
    ],
    howToUse: [
      "Enjoy 1 to 2 laddus as a snack or lunchbox sweet.",
      "Best served with warm milk in the morning or evening.",
      "Can also be enjoyed as a festive homemade treat.",
    ],
    ingredients: [
      "Ragi Flour",
      "Ilachi Powder",
      "Organic Jaggery Powder",
      "Cashew",
      "Badam",
      "Buffalo Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place. Keep away from direct sunlight and refrigerate in warm climates for longer freshness.",
    tags: ["kids"],
  },
  {
    name: "Dry Fruit Laddu",
    isTrending: true,
    category: "Sugar Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 339, weightGrams: 250 },
      { quantity: "500g", price: 669, weightGrams: 500 },
      { quantity: "1kg", price: 1299, weightGrams: 1000 },
    ],
    description:
      "Dry Fruit Laddu is a rich, festive sweet made with a generous mix of cashew, almond, pistachio, kishmish, pumpkin seeds, sunflower seeds, watermelon seeds, black dates, coconut powder, and Buffalo Ghee. Every bite is packed with crunch, natural sweetness, and depth of flavor. It is a premium sweet crafted for indulgence with wholesome ingredients.",
    healthBenefits: [
      "Dates and raisins provide natural sweetness and quick energy.",
      "Nuts and seeds add richness, crunch, and satisfying texture.",
      "Pumpkin, sunflower, and watermelon seeds bring added variety to every bite.",
      "A more nourishing sweet option for festive snacking.",
      "Keeps you fuller for longer than lighter sugary snacks.",
    ],
    howToUse: [
      "Enjoy 1 laddu as a wholesome snack or after-meal sweet.",
      "Serve during festivals, family gatherings, or gifting occasions.",
      "Pairs well with warm milk or as a quick energy bite during busy days.",
    ],
    ingredients: [
      "Cashew",
      "Almond",
      "Pistachio",
      "Kishmish",
      "Pumpkin Seeds",
      "Sunflower Seeds",
      "Water Melon Seeds",
      "Black Dates",
      "Coconut Powder",
      "Buffalo Ghee Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool and dry place. Refrigerate if the weather is hot to preserve freshness and taste.",
    tags: ["kids"],
  },
  {
    name: "Gondh Laddu",
    isTrending: true,
    category: "Sugar Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 279, weightGrams: 250 },
      { quantity: "500g", price: 539, weightGrams: 500 },
      { quantity: "1kg", price: 1069, weightGrams: 1000 },
    ],
    description:
      "Gondh Laddu is a rich traditional sweet made with gond, makhana, wheat flour, jaggery, cashew nuts, almonds, pistachio, cardamom powder, dry ginger, nutmeg, Buffalo Ghee, and dry coconut. It is deeply aromatic, flavorful, and wonderfully satisfying. Crafted in a festive homestyle style, it brings warmth, richness, and tradition to every bite.",
    healthBenefits: [
      "Gond and makhana make this sweet hearty and satisfying.",
      "Nuts and dry fruits add richness and a premium texture.",
      "Dry ginger and nutmeg contribute warmth and depth of flavor.",
      "Jaggery keeps the sweetness rooted in a traditional recipe style.",
      "A dense festive sweet that feels nourishing in small portions.",
    ],
    howToUse: [
      "Enjoy 1 laddu a day as a rich and satisfying snack.",
      "Best had with warm milk, especially during cooler weather.",
      "Serve in moderation as it is a rich traditional sweet.",
    ],
    ingredients: [
      "Gond",
      "Makhana",
      "Wheat Flour",
      "Jaggery",
      "Cashew Nuts",
      "Almonds",
      "Pistachio",
      "Cardamom Powder",
      "Dry Ginger",
      "Nutmeg",
      "Buffalo Ghee",
      "Dry Coconut",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place away from moisture. Refrigerate during warmer months for better shelf life.",
  },
  {
    name: "Omega 3 Booster Laddu",
    isTrending: true,
    category: "Sugar Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 259, weightGrams: 250 },
      { quantity: "500g", price: 499, weightGrams: 500 },
      { quantity: "1kg", price: 949, weightGrams: 1000 },
    ],
    description:
      "Omega 3 Booster Laddu is made with flax seeds, sesame seeds, Buffalo Ghee, dates, and pure organic honey for a rich and naturally sweet snacking experience. It has a deep earthy taste balanced by the sweetness of dates and honey. This laddu is a wholesome option for those looking for a mindful sweet with everyday appeal.",
    healthBenefits: [
      "Flax seeds are commonly valued for omega-rich nourishment.",
      "Dates provide natural sweetness and quick energy.",
      "Sesame seeds add a wholesome traditional element.",
      "A smart snack option when you want something rich yet simple.",
      "Essential Omega-3 fatty acids help maintain skin care, hydration, and smoothness.",
    ],
    howToUse: [
      "Enjoy 1 laddu as a morning, evening, or pre-workout snack.",
      "Best paired with warm water, milk, or tea.",
      "Can be had as a quick bite when you need a satisfying sweet.",
    ],
    ingredients: ["Flax Seeds", "Sesame Seeds", "Buffalo Ghee", "Dates"],
    storageInformation:
      "Store in an airtight container in a cool and dry place. Refrigeration is recommended in warm climates to maintain freshness and texture.",
  },
  {
    name: "Everyday Assorted Sweet Pack",
    category: "Sugar Free Sweets",
    priceOptions: [
      {
        quantity: "3 varieties · 250g each",
        price: 719,
        originalPrice: 799,
        weightGrams: 750,
      },
    ],
    description:
      "Taste three everyday favourites in one 750g assorted pack. You receive a full 250g pack of every included sweet and save Rs.80 compared with buying them separately.",
    bundleContents: [
      "250g Sunnundalu",
      "250g Ragi Dry Fruit Laddu",
      "250g Omega 3 Booster Laddu",
    ],
    healthBenefits: [
      "Three distinct recipes bring grain, nuts, seeds, and dry fruits into one pack.",
      "Individually portioned 250g varieties make sharing and tasting easier.",
      "A practical assortment for family snacking or gifting.",
    ],
    howToUse: [
      "Open one variety at a time for everyday snacking.",
      "Serve all three together when sharing with family or guests.",
      "Enjoy in moderation as a rich homemade sweet.",
    ],
    ingredients: [
      "Black Gram",
      "Ragi Flour",
      "Nuts",
      "Flax Seeds",
      "Sesame Seeds",
      "Dates",
      "Jaggery",
      "Buffalo Ghee",
    ],
    storageInformation:
      "Keep every variety in its airtight pack in a cool, dry place. Refrigerate during warm weather for longer freshness.",
    tags: ["combo", "assorted", "kids"],
  },
  {
    name: "Traditional Laddu Trio Combo",
    category: "Sugar Free Sweets",
    priceOptions: [
      {
        quantity: "3 varieties · 250g each",
        price: 739,
        originalPrice: 829,
        weightGrams: 750,
      },
    ],
    description:
      "A comforting trio of traditional laddus with 250g of each variety. This 750g combo saves you Rs.90 compared with purchasing the three packs individually.",
    bundleContents: [
      "250g Sunnundalu",
      "250g Gondh Laddu",
      "250g Ragi Dry Fruit Laddu",
    ],
    healthBenefits: [
      "A varied selection of classic grain, gondh, jaggery, and nut-based sweets.",
      "Full 250g packs make it easy to share each recipe with the family.",
      "A homestyle assortment suited to festive serving and gifting.",
    ],
    howToUse: [
      "Serve the trio together on a festive sweet plate.",
      "Enjoy one laddu as a snack or after-meal sweet.",
      "Pair with warm milk, tea, or coffee.",
    ],
    ingredients: [
      "Black Gram",
      "Ragi Flour",
      "Gondh",
      "Makhana",
      "Jaggery",
      "Nuts",
      "Buffalo Ghee",
      "Cardamom",
    ],
    storageInformation:
      "Keep every variety sealed in a cool, dry place away from moisture. Refrigerate during hot weather.",
    tags: ["combo", "traditional", "kids"],
  },
  {
    name: "Dry Fruit Wellness Assorted Pack",
    isTrending: true,
    category: "Sugar Free Sweets",
    priceOptions: [
      {
        quantity: "3 varieties · 250g each",
        price: 799,
        originalPrice: 899,
        weightGrams: 750,
      },
    ],
    description:
      "Explore three nutty and seed-rich recipes with a full 250g of every variety. The 750g assorted pack saves you Rs.100 against the individual pack prices.",
    bundleContents: [
      "250g Dry Fruit Laddu",
      "250g Ragi Dry Fruit Laddu",
      "250g Omega 3 Booster Laddu",
    ],
    healthBenefits: [
      "Combines dry fruits, ragi, flax seeds, and sesame across three recipes.",
      "Each 250g variety offers a different flavour and texture.",
      "A satisfying assortment for mindful snacking and sharing.",
    ],
    howToUse: [
      "Rotate between the three varieties for a different snack each day.",
      "Serve as part of a festive platter or gift hamper.",
      "Enjoy in moderation with milk, tea, or coffee.",
    ],
    ingredients: [
      "Dry Fruits",
      "Ragi Flour",
      "Flax Seeds",
      "Sesame Seeds",
      "Dates",
      "Jaggery",
      "Honey",
      "Buffalo Ghee",
    ],
    storageInformation:
      "Store each variety in its airtight pack away from heat and moisture. Refrigeration is recommended in warm climates.",
    tags: ["combo", "assorted", "dry fruits"],
  },
  {
    name: "Premium Festive Sweet Trio Combo",
    isTrending: true,
    category: "Sugar Free Sweets",
    priceOptions: [
      {
        quantity: "3 varieties · 250g each",
        price: 819,
        originalPrice: 899,
        weightGrams: 750,
      },
    ],
    description:
      "Bring home three rich festive favourites, with no tiny sampler portions: every sweet comes as a complete 250g pack. The 750g combo saves Rs.80 versus buying each pack separately.",
    bundleContents: [
      "250g Dry Fruit Laddu",
      "250g Gondh Laddu",
      "250g Sunnundalu",
    ],
    healthBenefits: [
      "A rich mix of dry fruits, gondh, black gram, and traditional ingredients.",
      "Three full-sized varieties make the combo suitable for gifting or sharing.",
      "Different textures offer more variety on a festive sweet plate.",
    ],
    howToUse: [
      "Arrange all three varieties on a festive serving plate.",
      "Gift the sealed packs together as a premium sweet assortment.",
      "Enjoy one laddu at a time as a rich snack or dessert.",
    ],
    ingredients: [
      "Dry Fruits",
      "Gondh",
      "Makhana",
      "Black Gram",
      "Jaggery",
      "Dates",
      "Buffalo Ghee",
      "Cardamom",
    ],
    storageInformation:
      "Store the sealed packs in a cool, dry place away from direct sunlight. Refrigerate in hot weather to preserve freshness.",
    tags: ["combo", "premium", "festive"],
  },
  {
    name: "All-Sweets Tasting Combo",
    isTrending: true,
    category: "Sugar Free Sweets",
    priceOptions: [
      {
        quantity: "All 5 varieties · 250g each",
        price: 1329,
        originalPrice: 1449,
        weightGrams: 1250,
      },
    ],
    description:
      "Taste the complete sweet collection in one generous combo. It includes a full 250g pack of all five varieties, for 1.25kg in total, and saves you Rs.120 against their individual prices.",
    bundleContents: [
      "250g Sunnundalu",
      "250g Ragi Dry Fruit Laddu",
      "250g Dry Fruit Laddu",
      "250g Gondh Laddu",
      "250g Omega 3 Booster Laddu",
    ],
    healthBenefits: [
      "The complete assortment lets everyone discover their favourite recipe.",
      "Five full 250g packs offer plenty of variety for families and gatherings.",
      "Includes traditional grain, dry fruit, gondh, nut, and seed-based sweets.",
    ],
    howToUse: [
      "Serve all five varieties together for celebrations or family gatherings.",
      "Open packs as needed to keep the remaining varieties fresh.",
      "Share as a complete tasting gift for someone who wants to try everything.",
    ],
    ingredients: [
      "Black Gram",
      "Ragi Flour",
      "Dry Fruits",
      "Gondh",
      "Makhana",
      "Flax Seeds",
      "Sesame Seeds",
      "Dates",
      "Jaggery",
      "Buffalo Ghee",
    ],
    storageInformation:
      "Keep each variety sealed in its airtight pack in a cool, dry place. Refrigerate during warm weather for longer freshness.",
    tags: ["combo", "all varieties", "festive"],
  },
];
