import type { ProductContentEntry } from "@/data/products/guilt-free-sweets";

export type ProductFaq = {
  question: string;
  answer: string;
};

const joinPreview = (values: string[], count = 4) => values.slice(0, count).join(", ");

export function getProductFaqs(product: ProductContentEntry): ProductFaq[] {
  const introIngredients = joinPreview(product.ingredients);
  const howToUseSummary = product.howToUse.slice(0, 2).join(" ");

  if (product.category === "Hair Oils") {
    return [
      {
        question: `What makes ${product.name} useful in a hair care routine?`,
        answer: `${product.name} is made with ${introIngredients}. It is designed as a focused hair care oil that can fit into a regular scalp and hair nourishment routine.`,
      },
      {
        question: `How should I apply ${product.name}?`,
        answer: howToUseSummary,
      },
      {
        question: `Can I use ${product.name} regularly?`,
        answer: `${product.name} can be used as part of a consistent self-care routine based on your comfort, hair type, and wash schedule.`,
      },
      {
        question: `How should I store ${product.name} after opening?`,
        answer: product.storageInformation,
      },
    ];
  }

  if (product.category.includes("Pickles") || product.category.includes("Powders")) {
    return [
      {
        question: `What does ${product.name} pair well with?`,
        answer: `${product.name} works well alongside everyday meals, especially when you want to add bold flavor and variety to rice, breakfast items, or side dishes.`,
      },
      {
        question: `How should I use ${product.name} for the best experience?`,
        answer: howToUseSummary,
      },
      {
        question: `What ingredients stand out in ${product.name}?`,
        answer: `${product.name} features ${introIngredients}${product.ingredients.length > 4 ? ", and more" : ""}, giving it its distinct taste and character.`,
      },
      {
        question: `How should I store ${product.name} to keep it fresh?`,
        answer: product.storageInformation,
      },
    ];
  }

  if (product.category === "Malts and Mixes" || product.category === "Combo Packs") {
    return [
      {
        question: `Can I include ${product.name} in my daily routine?`,
        answer: `${product.name} can be part of a balanced daily routine when used in the serving style suggested above and enjoyed according to your preference.`,
      },
      {
        question: `What is the best way to prepare ${product.name}?`,
        answer: howToUseSummary,
      },
      {
        question: `What goes into ${product.name}?`,
        answer: `${product.name} includes ${introIngredients}${product.ingredients.length > 4 ? ", and other carefully selected ingredients" : ""}.`,
      },
      {
        question: `How should I store ${product.name} after opening?`,
        answer: product.storageInformation,
      },
    ];
  }

  return [
    {
      question: `What makes ${product.name} a special choice?`,
      answer: product.description,
    },
    {
      question: `What is the best way to enjoy ${product.name}?`,
      answer: howToUseSummary,
    },
    {
      question: `What ingredients are used in ${product.name}?`,
      answer: `${product.name} is prepared with ${introIngredients}${product.ingredients.length > 4 ? ", and more" : ""}.`,
    },
    {
      question: `How should I store ${product.name} to keep it fresh?`,
      answer: product.storageInformation,
    },
  ];
}
