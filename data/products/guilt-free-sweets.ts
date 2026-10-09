export type ProductContentEntry = {
  name: string;
  category: string;
  priceOptions: Array<{
    quantity: string;
    price: number;
    /** Net product weight in grams (excluding packaging). Shown as approx. weight on product page. Used for shipping calculation. */
    weightGrams?: number;
  }>;
  description: string;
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

export const guiltFreeSweets: ProductContentEntry[] = [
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
    reviews: [
      { user: "Amit", rating: 5, text: "Absolutely delicious and fresh!" },
      { user: "Priya", rating: 4, text: "Loved the traditional taste." },
      {
        user: "Ravi",
        rating: 5,
        text: "Perfect for gifting, everyone loved it.",
      },
      { user: "Sneha", rating: 4, text: "Healthy and tasty, will buy again." },
      { user: "Vikram", rating: 5, text: "Reminds me of home!" },
    ],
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
      { quantity: "250g", price: 319, weightGrams: 250 },
      { quantity: "500g", price: 629, weightGrams: 500 },
      { quantity: "1kg", price: 1249, weightGrams: 1000 },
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
];
