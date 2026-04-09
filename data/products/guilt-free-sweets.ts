export type ProductContentEntry = {
  name: string;
  category: string;
  priceOptions: Array<{
    quantity: string;
    price: number;
  }>;
  description: string;
  healthBenefits: string[];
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
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 199 },
      { quantity: "500g", price: 389 },
      { quantity: "1kg", price: 749 },
    ],
    description:
      "Sunnundalu is a traditional homemade sweet made with black gram powder, organic jaggery powder, and cow ghee. It has a rich, earthy taste and a comforting texture that makes it both satisfying and nourishing. This classic sweet is a simple way to enjoy timeless ingredients in a wholesome everyday treat.",
    healthBenefits: [
      "Supports steady energy with the wholesome combination of black gram and jaggery.",
      "Provides plant-based protein from black gram powder.",
      "Includes jaggery for a more traditional sweetening option.",
      "Cow ghee adds richness and makes the laddu more satisfying.",
      "A homestyle sweet made with familiar pantry ingredients.",
    ],
    howToUse: [
      "Enjoy 1 to 2 laddus as a mid-morning or evening snack.",
      "Pairs well with warm milk, tea, or coffee.",
      "Can be served as a traditional after-meal sweet.",
    ],
    ingredients: ["Black Gram Powder", "Organic Jaggery Powder", "Cow Ghee"],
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
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 229 },
      { quantity: "500g", price: 449 },
      { quantity: "1kg", price: 869 },
    ],
    description:
      "Ragi Dry Fruit Laddu brings together ragi flour, organic jaggery, cashew, badam, ilachi powder, and cow ghee in a rich and flavorful sweet. It offers a nutty taste, gentle sweetness, and a pleasant cardamom aroma. This laddu is ideal for those who enjoy traditional sweets with the added richness of dry fruits.",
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
      "Cow Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place. Keep away from direct sunlight and refrigerate in warm climates for longer freshness.",
    tags: ["kids"],
  },
  {
    name: "Dry Fruit Laddu",
    isTrending: true,
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 299 },
      { quantity: "500g", price: 579 },
      { quantity: "1kg", price: 1149 },
    ],
    description:
      "Dry Fruit Laddu is a rich, festive sweet made with a generous mix of cashew, almond, pistachio, kishmish, pumpkin seeds, sunflower seeds, watermelon seeds, black dates, coconut powder, and cow ghee. Every bite is packed with crunch, natural sweetness, and depth of flavor. It is a premium sweet crafted for indulgence with wholesome ingredients.",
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
      "Cow Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool and dry place. Refrigerate if the weather is hot to preserve freshness and taste.",
    tags: ["kids"],
  },
  {
    name: "Dry Fruits Chikki",
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 279 },
      { quantity: "500g", price: 549 },
      { quantity: "1kg", price: 1069 },
    ],
    description:
      "Dry Fruits Chikki is a crunchy sweet made with premium nuts, seeds, coconut powder, organic jaggery powder, and cow ghee. It combines the richness of dry fruits with the satisfying bite of traditional chikki. This is a flavorful snack for anyone who enjoys a crisp, sweet treat with nourishing ingredients.",
    healthBenefits: [
      "Offers natural energy from jaggery and dried fruits.",
      "Nuts and seeds provide satisfying crunch and richness.",
      "Pumpkin and sunflower seeds add variety to the ingredient mix.",
      "A better everyday snack option than many heavily processed sweets.",
      "Ideal for those who enjoy a crunchy traditional sweet.",
    ],
    howToUse: [
      "Enjoy as a crunchy snack between meals or with tea.",
      "Carry during travel or work breaks for a quick sweet bite.",
      "Serve as a traditional snack platter item during gatherings.",
    ],
    ingredients: [
      "Cashew",
      "Almond",
      "Pistachio",
      "Kishmish",
      "Pumpkin Seeds",
      "Sunflower Seeds",
      "Water Melon Seeds",
      "Coconut Powder",
      "Organic Jaggery Powder",
      "Cow Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place. Keep away from humidity to maintain its crisp texture.",
    tags: ["kids"],
  },
  {
    name: "Nuvvula Laddu",
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 189 },
      { quantity: "500g", price: 369 },
      { quantity: "1kg", price: 699 },
    ],
    description:
      "Nuvvula Laddu is a simple and traditional sweet made with sesame seeds, organic jaggery powder, ilachi powder, and cow ghee. It has a deep roasted flavor, mild sweetness, and comforting homemade taste. This classic laddu celebrates the natural goodness of sesame in a timeless way.",
    healthBenefits: [
      "Sesame seeds add a wholesome, traditional base to the laddu.",
      "Organic jaggery offers a classic sweetening touch.",
      "Cardamom adds aroma and a pleasant flavor finish.",
      "A simple ingredient sweet that feels comforting and satisfying.",
      "Makes for a filling sweet snack in small portions.",
    ],
    howToUse: [
      "Enjoy 1 to 2 laddus as a snack or after meals.",
      "Pairs well with warm milk or evening tea.",
      "Can be served as a traditional sweet for all age groups.",
    ],
    ingredients: [
      "Sesame Seeds",
      "Organic Jaggery Powder",
      "Ilachi Powder",
      "Cow Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place. Keep away from moisture for best taste and texture.",
  },
  {
    name: "Flax Seeds Laddu",
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 189 },
      { quantity: "500g", price: 369 },
      { quantity: "1kg", price: 699 },
    ],
    description:
      "Flax Seeds Laddu is a hearty blend of flax seeds, ground nuts, walnuts, sesame seeds, badam, black dates, and cow ghee. It has a rich nutty taste with natural sweetness from dates and a wholesome bite from seeds and nuts. This laddu is a smart option for those who want a satisfying sweet snack with depth of flavor.",
    healthBenefits: [
      "Flax seeds are valued for their wholesome fat profile.",
      "Walnuts and badam add richness and nut-based nourishment.",
      "Black dates provide natural sweetness and energy.",
      "Ground nuts and sesame seeds make the laddu more filling.",
      "A balanced sweet snack with nuts, seeds, and natural sweetness.",
      "Flax seeds are a fantastic source of Omega-3s that promote healthy skin care.",
    ],
    howToUse: [
      "Have 1 laddu in the morning or as an evening snack.",
      "Can be enjoyed before or after physical activity as a quick bite.",
      "Pairs nicely with warm milk or herbal tea.",
    ],
    ingredients: [
      "Flax Seeds",
      "Ground Nuts",
      "Walnuts",
      "Sesame Seeds",
      "Badam",
      "Black Dates",
      "Cow Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place. Refrigeration is recommended in warm weather to preserve freshness.",
  },
  {
    name: "Rice Bran Laddu",
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 199 },
      { quantity: "500g", price: 389 },
      { quantity: "1kg", price: 749 },
    ],
    description:
      "Rice Bran Laddu is a distinctive traditional sweet made with rice bran powder, sesame seeds, cow ghee, organic jaggery powder, and peanuts. It has a roasted, earthy flavor and a rich texture that makes it stand out from regular laddus. This is a wholesome choice for those who enjoy grain-based traditional sweets.",
    healthBenefits: [
      "Rice bran powder gives the laddu a wholesome grain-based character.",
      "Sesame seeds and peanuts add texture and richness.",
      "Organic jaggery brings a traditional sweetness to the recipe.",
      "A filling option for a mid-morning or evening bite.",
      "A unique homemade-style sweet made with simple ingredients.",
    ],
    howToUse: [
      "Enjoy 1 to 2 laddus as a snack with tea, coffee, or milk.",
      "Suitable as a midday or evening sweet bite.",
      "Can be served as a traditional homemade treat.",
    ],
    ingredients: [
      "Rice Bran Powder",
      "Sesame Seeds",
      "Cow Ghee",
      "Organic Jaggery Powder",
      "Peanuts",
    ],
    storageInformation:
      "Store in an airtight container in a cool and dry place. Keep sealed properly after opening to retain freshness.",
  },
  {
    name: "Gondh Laddu",
    isTrending: true,
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 279 },
      { quantity: "500g", price: 549 },
      { quantity: "1kg", price: 1069 },
    ],
    description:
      "Gondh Laddu is a rich traditional sweet made with gond, makhana, wheat flour, jaggery, cashew nuts, almonds, pistachio, cardamom powder, dry ginger, nutmeg, cow ghee, and dry coconut. It is deeply aromatic, flavorful, and wonderfully satisfying. Crafted in a festive homestyle style, it brings warmth, richness, and tradition to every bite.",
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
      "Cow Ghee",
      "Dry Coconut",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place away from moisture. Refrigerate during warmer months for better shelf life.",
  },
  {
    name: "Ragi Nuvvula Laddu",
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 199 },
      { quantity: "500g", price: 389 },
      { quantity: "1kg", price: 749 },
    ],
    description:
      "Ragi Nuvvula Laddu combines ragi flour and sesame seeds with organic jaggery powder, ilachi powder, coconut powder, and cow ghee. It has a roasted, nutty taste with mild sweetness and a soft aromatic finish. This laddu is a lovely blend of two familiar traditional ingredients brought together in a wholesome sweet.",
    healthBenefits: [
      "Ragi and sesame together create a hearty traditional combination.",
      "Organic jaggery adds sweetness with a homemade touch.",
      "Coconut powder adds richness and rounded flavor.",
      "Cardamom gives the laddu a pleasant aroma.",
      "A filling sweet option for everyday snack cravings.",
    ],
    howToUse: [
      "Have 1 to 2 laddus as a snack or with breakfast.",
      "Enjoy with warm milk or as an evening sweet bite.",
      "Suitable as a homemade-style treat for regular use.",
    ],
    ingredients: [
      "Ragi Flour",
      "Sesame Seeds",
      "Organic Jaggery Powder",
      "Ilachi Powder",
      "Coconut Powder",
      "Cow Ghee",
    ],
    storageInformation:
      "Store in an airtight container in a cool, dry place. Refrigerate in hot weather to keep it fresh longer.",
  },
  {
    name: "Omega 3 Booster Laddu",
    isTrending: true,
    category: "Guilt Free Sweets",
    priceOptions: [
      { quantity: "250g", price: 259 },
      { quantity: "500g", price: 499 },
      { quantity: "1kg", price: 949 },
    ],
    description:
      "Omega 3 Booster Laddu is made with flax seeds, sesame seeds, cow ghee, dates, and pure organic honey for a rich and naturally sweet snacking experience. It has a deep earthy taste balanced by the sweetness of dates and honey. This laddu is a wholesome option for those looking for a mindful sweet with everyday appeal.",
    healthBenefits: [
      "Flax seeds are commonly valued for omega-rich nourishment.",
      "Dates provide natural sweetness and quick energy.",
      "Sesame seeds add a wholesome traditional element.",
      "Honey and dates reduce the need for heavily refined sweetness.",
      "A smart snack option when you want something rich yet simple.",
      "Essential Omega-3 fatty acids help maintain skin care, hydration, and smoothness.",
    ],
    howToUse: [
      "Enjoy 1 laddu as a morning, evening, or pre-workout snack.",
      "Best paired with warm water, milk, or tea.",
      "Can be had as a quick bite when you need a satisfying sweet.",
    ],
    ingredients: [
      "Flax Seeds",
      "Sesame Seeds",
      "Cow Ghee",
      "Dates",
      "Pure Organic Honey",
    ],
    storageInformation:
      "Store in an airtight container in a cool and dry place. Refrigeration is recommended in warm climates to maintain freshness and texture.",
  },
];
