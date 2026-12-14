import { foodMenu } from "@/data/food-menu";
import { kitchenTransportDamage, refusingDamagedDelivery } from "@/lib/delivery-damage-policy";
import {
  FOOD_FREE_CHOCOLATE_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_LOYALTY_COUPON_VALUE,
  FOOD_LOYALTY_MILESTONE_SIZE,
  FOOD_LOYALTY_ORDER_THRESHOLD,
  FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL,
  FOOD_REWARD_DISCOUNT_PERCENT,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MAX_DISCOUNT,
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
  FOOD_REWARD_VALIDITY_DAYS,
} from "@/lib/food/rewards";
import { DINNER_DEADLINE_HOUR, LUNCH_DEADLINE_HOUR } from "@/lib/food/slots";
import { getAllProductContent, getProductHref } from "@/lib/product-content";
import { ALL_COUPONS, applyShippingCoupon, FIRSTBUY_THRESHOLD, FREE_SHIPPING_THRESHOLD } from "@/lib/services/shipping-fees";
import type { ChatLanguage, StoreChatReply } from "@/lib/store-chat";

type Store = "food" | "shelf";

const supportLink = { label: "Contact the kitchen", href: "/contact-us" };
const shippingLink = { label: "Delivery policy", href: "/shipping-policy" };
const foodMenuLink = { label: "Browse the food menu", href: "/food/all" };
const shelfCatalogLink = { label: "Shop the Shelf Collection", href: "/products" };
const shelfProducts = getAllProductContent();
const containsChicken = (text: string) => /\bchicken\b/i.test(text);
const freshChickenLinks = foodMenu
  .filter((dish) => containsChicken(dish.name) || dish.comboItems?.some(({ name }) => containsChicken(name)))
  .map(({ id, name }) => ({ label: name, href: `/food/${id}`, group: "Pulavs & Curries" }));
const shelfChickenLinks = shelfProducts
  .filter((product) => [product.name, ...product.ingredients, ...(product.bundleContents ?? [])].some(containsChicken))
  .map(({ name }) => ({ label: name, href: getProductHref(name), group: "Shelf Collection" }));
const shelfDeliveryEstimate = "Standard delivery is generally estimated at 5–7 business days after dispatch.";
const featuredDishes = foodMenu.filter((dish) => dish.isMustTry || dish.isChefSpecial || dish.isPopular);
const shelfDiscounts = ALL_COUPONS.filter(({ code }) => code !== "FIRSTBUY").map(({ code, minOrder }) => ({
  code,
  minOrder,
  discount: applyShippingCoupon(code, minOrder).orderDiscount,
}));
const supportReply = {
  text: "I can help with Bhagi’s Kitchen’s menu, Shelf products, offers, delivery and store policies. For anything I haven’t covered, ask the kitchen directly.",
  links: [supportLink],
} satisfies StoreChatReply;

const topics = {
  aboutChitti: {
    title: "Chitti’s name, introduction and greetings",
    text: "Chitti is Bhagi’s Kitchen’s chat helper for its food menu, Shelf Collection, offers and delivery. It can chat in English, Telugu and Hindi.",
    links: [],
  },
  foodDelivery: {
    title: "Ready-to-Eat local delivery, service areas, and pickup",
    text: "Fresh meals are available for local delivery in our Hyderabad service area or for self pickup. Enter your address at checkout to confirm coverage and see the delivery estimate.",
    links: [shippingLink],
  },
  shelfShipping: {
    title: "Shelf Collection parcel shipping, serviceable pincodes and delivery time",
    text: `Shelf Collection orders ship to serviceable pincodes in India. ${shelfDeliveryEstimate} Check your pincode at checkout for availability and shipping charges.`,
    links: [shippingLink],
  },
  foodTimeline: {
    title: "Ready-to-Eat delivery timing and meal slot estimates",
    text: "Fresh meals are delivered around your confirmed lunch or dinner slot in our Hyderabad service area. Rider arrival times are approximate.",
    links: [shippingLink],
  },
  shelfTimeline: {
    title: "Shelf Collection processing time and standard parcel delivery estimate",
    text: `Shelf Collection orders are generally processed within 1–2 business days after payment confirmation. ${shelfDeliveryEstimate}`,
    links: [shippingLink],
  },
  mealSlots: {
    title: "Fresh meal slots, same-day order cutoffs, ordering for lunch or dinner",
    text: `Same-day orders close at ${LUNCH_DEADLINE_HOUR} AM for lunch and ${DINNER_DEADLINE_HOUR - 12} PM for dinner (India time). Choose your date and meal at checkout to see the available slots.`,
    links: [foodMenuLink],
  },
  freeDelivery: {
    title: "Free delivery threshold and radius for Ready-to-Eat orders",
    text: `Ready-to-Eat orders of ₹${FOOD_FREE_DELIVERY_THRESHOLD} or more qualify for free delivery within ${FOOD_FREE_DELIVERY_RADIUS_KM} km of the kitchen, based on the confirmed address. Checkout shows the fee for other eligible addresses.`,
    links: [shippingLink],
  },
  foodMenu: {
    title: "Browse or order fresh pulavs, curries, starters and combos",
    text: "Browse made-to-order pulavs, curries, starters and combos. The menu shows vegetarian options and lets you pick a dish and size before choosing a meal slot at checkout.",
    links: [foodMenuLink],
  },
  menuFavourites: {
    title: "Bestsellers, favourites and dish recommendations",
    text: `Each dish has its own signature taste and rich flavours. The food menu features ${featuredDishes.slice(0, 8).map(({ name }) => name).join(", ")}. These are featured picks. No sales ranking is available.`,
    guidance: {
      en: "Every dish has its own signature taste and plenty of rich flavour. Craving a pulav, curry or starter? I’ll help you pick.",
      te: "ప్రతి వంటకం దాని ప్రత్యేకమైన రుచితో అదిరిపోతుంది. పులావ్, కర్రీ, స్టార్టర్‌లో ఏది తినాలనిపిస్తోంది? ఎంచుకోవడంలో నేను సాయం చేస్తాను.",
      hi: "हर डिश का अपना ख़ास स्वाद है। पुलाव, करी या स्टार्टर में से क्या खाने का मन है? मैं चुनने में मदद कर सकता हूँ।",
    },
    links: [foodMenuLink],
  },
  shelfCatalog: {
    title: "Browse or shop Shelf Collection sweets, chocolates and packaged products",
    text: `The Shelf Collection ships packaged products within India to serviceable pincodes. Current catalog categories: ${[...new Set(shelfProducts.map(({ category }) => category))].join(", ")}. Use checkout to confirm coverage and shipping fees.`,
    links: [shelfCatalogLink],
  },
  bulk: {
    title: "Bulk, catering, office, or party orders and custom requests",
    text: "For bulk orders, office lunches or party catering, contact the kitchen at least 24 hours in advance. Ask the kitchen directly about customization and availability.",
    links: [supportLink],
  },
  refunds: {
    title: "Refunds, spills on the way to a pickup point, damaged delivery refusal, returns and cancellations",
    text: [
      kitchenTransportDamage,
      refusingDamagedDelivery,
      "The doorstep refusal process also applies to a rider the customer booked. If the customer already accepted the parcel and then noticed damage, have them contact kitchen support promptly for review. Ordinary transport concerns with a customer-booked rider go to the transport provider after sealed handover.",
      "A verified missing or wrong item, a material mismatch, spoilage, unsafe or seal-compromising damage, a missed accepted preparation instruction, or a qualifying material delay may lead to a refund, replacement or other remedy. Change of mind and taste preferences do not qualify for refunds. Food is not eligible for general returns.",
      "Report visible issues to kitchen support within 2 hours of Ready-to-Eat delivery or pickup, or within 24 hours of Shelf Collection delivery. Share order details and photos or video with support. These windows do not limit mandatory consumer rights.",
      "For Shelf Collection, request cancellation within 2 hours of ordering and before processing starts. For Ready-to-Eat, contact the kitchen immediately while the order is still unaccepted and no work has begun. Confirmed kilogram, customized, party and bulk orders cannot be cancelled.",
      "If we cannot accept a paid order, we refund the amount collected. When the kitchen cancels due to unavailability, it initiates the refund to the original payment method within 24–48 hours. Other approved refunds are initiated within 7 business days. Payment providers can take longer to credit the refund.",
    ].join(" "),
    guidance: {
      en: `${kitchenTransportDamage}\n\n${refusingDamagedDelivery} Already accepted it? Let us know promptly so we can review it.`,
      te: "పికప్ పాయింట్‌కి తీసుకొస్తున్నప్పుడు సహా, మా టీమ్ తీసుకొచ్చే దారిలో ఆహారం ఒలికినా లేదా దెబ్బతిన్నా, పరిశీలించి దెబ్బతిన్న ఆహారానికి చెల్లించిన డబ్బు తిరిగి ఇస్తాం.\n\nరైడర్ లేదా కొరియర్ తెచ్చిన పార్సిల్ లీక్ అవుతున్నా, సీల్ తెరుచుకున్నా లేదా ఆహారం దెబ్బతిన్నట్టు కనిపించినా, పార్సిల్ తీసుకోకుండా మాకు వెంటనే చెప్పండి. నష్టం జరిగిందనీ, మీరు పార్సిల్ తీసుకోలేదనీ నిర్ధారించుకున్నాక రీఫండ్ ఇస్తాం. ఇప్పటికే తీసుకున్నారా? పరిశీలించడానికి వీలుగా వెంటనే మాకు చెప్పండి.",
      hi: "अगर हमारी टीम के लाते समय खाना छलक जाए या ख़राब हो जाए, चाहे वह तय पिकअप पॉइंट के रास्ते में हो, तो पुष्टि के बाद प्रभावित खाने का रिफ़ंड देंगे।\n\nअगर राइडर या कूरियर का पैकेट लीक हो रहा है, सील टूटी है या खाने को नुकसान दिख रहा है, तो पैकेट लेने से मना करें और हमें तुरंत बताएँ। नुकसान और पैकेट लेने से इनकार की पुष्टि के बाद रिफ़ंड देंगे। अगर पैकेट ले चुके हैं, तो तुरंत हमें बताएँ ताकि हम जाँच कर सकें।",
    },
    links: [{ label: "Cancellation & refund policy", href: "/refund-policy" }, supportLink],
  },
  orders: {
    title: "Track an order, payment problem, order status, or order history",
    text: "Open My Orders, enter the mobile number you used at checkout, and tap Find My Orders to see the status. If you can’t find the order or need help with a payment, contact the kitchen directly.",
    links: [{ label: "My Orders", href: "/my-orders" }, supportLink],
  },
  contact: {
    title: "Customer support, contact, phone, email and WhatsApp",
    text: "Use the contact page to reach Bhagi’s Kitchen by WhatsApp, phone or email.",
    links: [supportLink],
  },
  ingredients: {
    title: "Unlisted food ingredients, dietary requirements and allergens",
    text: "Check the listed ingredients on the product page. For allergens, cross-contact or ingredients that are not listed, confirm directly with the kitchen before ordering.",
    links: [supportLink],
  },
  ordering: {
    title: "How to place a new order, buy something, add an item to cart, or check out",
    text: "Open a menu item or product, choose its size, then add it to your cart and complete checkout. For a fresh meal, select an available lunch or dinner slot. For a Shelf parcel, check shipping with your pincode. Each store has its own checkout.",
    links: [foodMenuLink, shelfCatalogLink],
  },
  foodChicken: {
    title: "List chicken dishes, chicken curries, pulavs, starters and combos containing chicken",
    text: freshChickenLinks.length
      ? "Choose a fresh chicken dish or combo to see its options and add it to your food cart."
      : "The fresh menu currently has no chicken dishes listed.",
    links: freshChickenLinks,
  },
  shelfChicken: {
    title: "List chicken pickles and other Shelf products that contain chicken",
    text: shelfChickenLinks.length
      ? "Choose a chicken pickle to see the ingredients, pack sizes and prices."
      : "The Shelf Collection currently has no chicken products listed.",
    links: shelfChickenLinks,
  },
  foodOffers: {
    title: "Pulavs & Curries public offers: free chocolates, free delivery, next-order reward, ₹500 loyalty coupon",
    text: [
      "Pulavs & Curries offers",
      `• Three free Brown Chocolates are added automatically on a food subtotal of ₹${FOOD_FREE_CHOCOLATE_THRESHOLD} or more.`,
      `• Food orders of ₹${FOOD_FREE_DELIVERY_THRESHOLD} or more get free delivery within ${FOOD_FREE_DELIVERY_RADIUS_KM} km of the kitchen.`,
      `• Spend ₹${FOOD_REWARD_EARNING_THRESHOLD} or more on food to earn ${FOOD_REWARD_DISCOUNT_PERCENT}% off a future order, up to ₹${FOOD_REWARD_MAX_DISCOUNT}. It activates after delivery, lasts ${FOOD_REWARD_VALIDITY_DAYS} days and requires a ₹${FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL} food subtotal.`,
      `• Get a ₹${FOOD_LOYALTY_COUPON_VALUE} loyalty coupon after ${FOOD_LOYALTY_MILESTONE_SIZE} delivered food orders in the same calendar month, each with a subtotal of at least ₹${FOOD_LOYALTY_ORDER_THRESHOLD}, using the same mobile number. Use it once within ${FOOD_REWARD_VALIDITY_DAYS} days on a food subtotal of ₹${FOOD_LOYALTY_REDEMPTION_MIN_SUBTOTAL} or more.`,
      "Use one reward coupon per order. Qualifying food subtotals exclude delivery fees and are calculated before coupon discounts.",
    ].join("\n\n"),
    guidance: {
      en: `Pulavs & Curries offers\n• 3 free Brown Chocolates on ₹${FOOD_FREE_CHOCOLATE_THRESHOLD}+\n• Spend ₹${FOOD_REWARD_EARNING_THRESHOLD}+ to earn ${FOOD_REWARD_DISCOUNT_PERCENT}% off a later order (up to ₹${FOOD_REWARD_MAX_DISCOUNT})\n• Free delivery on ₹${FOOD_FREE_DELIVERY_THRESHOLD}+ within ${FOOD_FREE_DELIVERY_RADIUS_KM} km\n• ₹${FOOD_LOYALTY_COUPON_VALUE} loyalty coupon after ${FOOD_LOYALTY_MILESTONE_SIZE} qualifying deliveries in a month`,
      te: `Pulavs & Curries ఆఫర్లు\n• ₹${FOOD_FREE_CHOCOLATE_THRESHOLD}+ ఆర్డర్‌పై 3 Brown Chocolates ఉచితం\n• ₹${FOOD_REWARD_EARNING_THRESHOLD}+ ఆర్డర్‌తో తర్వాతి ఆర్డర్‌పై ${FOOD_REWARD_DISCOUNT_PERCENT}% తగ్గింపు (₹${FOOD_REWARD_MAX_DISCOUNT} వరకు)\n• ₹${FOOD_FREE_DELIVERY_THRESHOLD}+ ఆర్డర్‌పై ${FOOD_FREE_DELIVERY_RADIUS_KM} కి.మీ.లో ఉచిత డెలివరీ\n• ఒక నెలలో ${FOOD_LOYALTY_MILESTONE_SIZE} అర్హమైన డెలివరీల తర్వాత ₹${FOOD_LOYALTY_COUPON_VALUE} కూపన్`,
      hi: `Pulavs & Curries ऑफ़र\n• ₹${FOOD_FREE_CHOCOLATE_THRESHOLD}+ पर 3 Brown Chocolates मुफ़्त\n• ₹${FOOD_REWARD_EARNING_THRESHOLD}+ के ऑर्डर से अगले ऑर्डर पर ${FOOD_REWARD_DISCOUNT_PERCENT}% छूट (₹${FOOD_REWARD_MAX_DISCOUNT} तक)\n• ₹${FOOD_FREE_DELIVERY_THRESHOLD}+ पर ${FOOD_FREE_DELIVERY_RADIUS_KM} किमी के अंदर मुफ़्त डिलीवरी\n• एक महीने में ${FOOD_LOYALTY_MILESTONE_SIZE} योग्य डिलीवरी के बाद ₹${FOOD_LOYALTY_COUPON_VALUE} का कूपन`,
    },
    links: [{ label: "Food offers and full rules", href: "/food/rewards" }],
  },
  shelfOffers: {
    title: "Shelf Collection public offers: FIRSTBUY, FLAT50, FLAT100 and automatic free shipping",
    text: [
      "Shelf Collection offers",
      ...ALL_COUPONS.map(({ code, minOrder }) => code === "FIRSTBUY"
        ? `• ${code} gives eligible first-time customers free shipping from ₹${minOrder}. Checkout checks eligibility using the mobile number.`
        : `• ${code} takes ₹${applyShippingCoupon(code, minOrder).orderDiscount} off a Shelf subtotal of ₹${minOrder} or more.`),
      `• Free shipping applies automatically on eligible Shelf orders from ₹${FREE_SHIPPING_THRESHOLD}. You can combine this automatic shipping benefit with an eligible merchandise discount.`,
    ].join("\n\n"),
    guidance: {
      en: `Shelf Collection offers\n• ${shelfDiscounts.map(({ code, discount, minOrder }) => `${code}: ₹${discount} off ₹${minOrder}+`).join(" or ")}\n• FIRSTBUY: Free shipping on eligible first orders from ₹${FIRSTBUY_THRESHOLD}\n• Automatic free shipping from ₹${FREE_SHIPPING_THRESHOLD} on eligible orders`,
      te: `Shelf Collection ఆఫర్లు\n• ${shelfDiscounts.map(({ code, discount, minOrder }) => `${code}: ₹${minOrder}+ పై ₹${discount} తగ్గింపు`).join(" లేదా ")}\n• FIRSTBUY: అర్హమైన తొలి ఆర్డర్‌పై ₹${FIRSTBUY_THRESHOLD} నుంచి ఉచిత షిప్పింగ్\n• అర్హమైన ₹${FREE_SHIPPING_THRESHOLD}+ ఆర్డర్‌పై కూపన్ లేకుండానే ఉచిత షిప్పింగ్`,
      hi: `Shelf Collection ऑफ़र\n• ${shelfDiscounts.map(({ code, discount, minOrder }) => `${code}: ₹${minOrder}+ पर ₹${discount} की छूट`).join(" या ")}\n• FIRSTBUY: ₹${FIRSTBUY_THRESHOLD} से योग्य पहले ऑर्डर पर मुफ़्त शिपिंग\n• ₹${FREE_SHIPPING_THRESHOLD}+ के योग्य ऑर्डर पर बिना कूपन मुफ़्त शिपिंग`,
    },
    links: [shelfCatalogLink],
  },
} satisfies Record<string, StoreChatReply & { title: string; guidance?: Record<ChatLanguage, string> }>;

const products = shelfProducts.map((product) => {
  const href = getProductHref(product.name);
  const packs = product.priceOptions.map(({ quantity, price }) => `${quantity} for ₹${price}`);
  return {
    id: href,
    store: "shelf" as const,
    title: product.name,
    text: [
      product.name,
      `Packs: ${packs.join(", ")}.`,
      product.bundleContents?.length ? `Includes: ${product.bundleContents.join(", ")}.` : "",
      product.ingredients.length ? `Listed ingredients: ${product.ingredients.join(", ")}.` : "",
      product.storageInformation,
    ].filter(Boolean).join("\n\n"),
    links: [{ label: "View product", href }],
  };
});

const dishes = foodMenu.map((dish) => ({
  id: `/food/${dish.id}`,
  store: "food" as const,
  title: dish.name,
  text: [
    `${dish.name} (${dish.dietType === "veg" ? "vegetarian" : "non-vegetarian"})`,
    dish.description,
    dish.kgOnly
      ? "Available by the kilogram. See the menu for current options and prices."
      : dish.variants?.length
        ? `Menu sizes: ${dish.variants.map(({ label, price }) => `${label} for ₹${price}`).join(", ")}.`
        : `Menu price: ₹${dish.price}.`,
    dish.bonelessPricing ? "Open the dish for bone-in and boneless options and pricing." : "",
  ].filter(Boolean).join("\n\n"),
  links: [{ label: "View dish", href: `/food/${dish.id}` }],
}));

const items = [...products, ...dishes];
const answers = new Map<string, StoreChatReply>([
  ...Object.entries(topics),
  ...items.map((item) => [item.id, item] as const),
]);

export function hasStoreChatAnswer(id: string) {
  return answers.has(id);
}

const storeFacts = Object.entries(topics).map(([id, { title, text }]) => `${id} (${title}): ${text}`).join("\n");
const catalogIndex = items.map(({ id, title }) => `${id}: ${title}`).join("\n");

export function getStoreChatFacts(page: string, store: Store, messages: string[], previousSources: string[]) {
  const mentioned = messages.map((message) => findItem(normalize(message), store)?.id);
  const detailIds = [...new Set([page, ...mentioned, ...previousSources])].filter((id) => id?.startsWith("/")).slice(0, 4);
  const productDetails = detailIds.flatMap((id) => {
    const entry = id && answers.get(id);
    return entry ? `${id}: ${entry.text}` : [];
  }).join("\n");

  return { storeFacts, catalogIndex, productDetails };
}

export function getStoreChatReply(ids: string[]): StoreChatReply {
  const entries = [...new Set(ids)].flatMap((id) => answers.get(id) ?? []);
  if (!entries.length) return supportReply;

  return {
    text: entries.map(({ text }) => text).join("\n\n"),
    links: [...new Map(entries.flatMap(({ links }) => links.map((link) => [link.href, link]))).values()],
  };
}

export function getStoreChatGuidance(ids: string[], language: ChatLanguage): StoreChatReply | undefined {
  const guidance = ids.flatMap((id) => {
    const topic = topics[id as keyof typeof topics];
    return topic && "guidance" in topic ? [topic.guidance[language]] : [];
  });
  if (!guidance.length || guidance.length !== ids.length) return;

  return { text: guidance.join("\n\n"), links: getStoreChatReply(ids).links, sources: ids };
}

function normalize(text: string) {
  const words = text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return ` ${words.replace(/\b(?:choclates|chocolates)\b/g, "chocolate").replace(/\bpulao\b/g, "pulav")} `;
}

function findItem(question: string, store: Store) {
  return items.filter((item) => question.includes(normalize(item.title))).sort((a, b) =>
    b.title.length - a.title.length || Number(b.store === store) - Number(a.store === store),
  )[0];
}

function matchingStoreTopics(words: string, itemStore: Store | undefined, foodTopic: string, shelfTopic: string) {
  const food = /\b(food|fresh|ready to eat|pulavs?|curries|cashback|free chocolates?)\b/.test(words);
  const shelf = /\b(shelf|packaged|pickles?|first ?buy|flat ?(?:50|100)|shipping)\b/.test(words);
  if (/\b(both|each store|all stores)\b/.test(words) || (food && shelf)) return [foodTopic, shelfTopic];
  const selected = food ? "food" : shelf ? "shelf" : itemStore;
  if (selected) return [selected === "food" ? foodTopic : shelfTopic];
  return [foodTopic, shelfTopic];
}

export function matchStoreQuestion(question: string, store: Store, page: string, previous: string): string[] {
  const words = normalize(question);
  const namedItem = findItem(words, store);
  const placeOrder = /\b(place (?:an?|my|the) order|order (?:something|here|through|via)|order from (?:the )?chat(?:bot)?|buy|purchase|add to (?:my )?cart|how (?:do|can) i order)\b/.test(words);
  if (/\b(refunds?|refunded|cancell?ation|cancel|return policy|returns)\b/.test(words) || /రీఫండ్|రిఫండ్|रिफ़ंड|रिफंड|रिफण्ड/.test(question)) return ["refunds"];
  if (/\b(damage[ds]?|spill(?:s|ed|ing)?|spilt|leak(?:s|ed|ing|age)?|broken seal|seal (?:is )?broken)\b/.test(words) &&
      /\b(food|order|meal|parcel|package|packet|courier|delivery|pickup|pick up|rider|arrived)\b/.test(words)) return ["refunds"];
  if (/\b(track|tracking|order status|order history|payment failed)\b/.test(words)) return ["orders"];
  if (/\b(bulk|catering|office lunch|party order|customisation|customization|spice level)\b/.test(words)) return ["bulk"];
  if (/\b(contact|whatsapp|email|phone|customer support)\b/.test(words)) return ["contact"];
  if (/\b(offers?|promotions?|discounts?|coupons?|rewards?|cashback|first ?buy|flat ?(?:50|100)|free shipping|free chocolates?)\b/.test(words) || /ఆఫర్|డిస్కౌంట్|ऑफ़र|ऑफर|डिस्काउंट/.test(question)) {
    return matchingStoreTopics(words, namedItem?.store, "foodOffers", "shelfOffers");
  }
  if (/\b(best ?sellers?|top selling|most popular|most ordered|customer favou?rites?)\b/.test(words) || /బెస్ట్ సెల్లర్|बेस्ट सेलर/.test(question)) return ["menuFavourites"];
  if (!placeOrder && /\bmy (?:food |shelf )?orders?\b/.test(words)) return ["orders"];
  if (/\b(free delivery|free shipping|shipping free|delivery free)\b/.test(words) && store === "food" && !/\b(shelf|parcel|packaged|shipping)\b/.test(words)) return ["freeDelivery"];
  if (/\b(timeline|timelines|how long|how many days|when|time|times|timing|timings|eta)\b/.test(words) &&
      /\b(deliver|delivered|delivery|shipping|ship|dispatch|arrive|arrival)\b/.test(words)) {
    const shelf = namedItem?.store === "shelf" || /\b(shelf|parcel|packaged|courier|chocolate|laddus?|sweets)\b/.test(words);
    const food = namedItem?.store === "food" || /\b(food|meal|meals|lunch|dinner|pulavs?|curries|ready to eat)\b/.test(words);
    if (shelf === food) return ["foodTimeline", "shelfTimeline"];
    return [shelf ? "shelfTimeline" : "foodTimeline"];
  }
  if (/\b(slot|slots|cutoff|cut off|lunch|dinner|booking|book)\b/.test(words) && !namedItem && !containsChicken(words)) return ["mealSlots"];
  if (/\b(deliver|delivery|shipping|ship|pincode|pin code|pickup|pick up|hyderabad)\b/.test(words)) {
    if (/\b(shelf|shipping|ship|parcel|packaged|pan india|across india)\b/.test(words) || (store === "shelf" && !/\b(food|meal|pulav|pickup|pick up)\b/.test(words))) return ["shelfShipping"];
    return ["foodDelivery"];
  }

  const pageItem = items.find(({ id }) => id === page);
  const item = namedItem ?? (/\b(it|this|that|these|ingredients|price|cost|storage|pack sizes|shelf life|how much)\b/.test(words)
    ? (/\bthis\b/.test(words) ? pageItem : undefined) ?? findItem(normalize(previous), store) ?? pageItem
    : undefined);
  if (/\b(allergy|allergies|allergic|allergen|allergens|cross contact|safe to eat|gluten free|nut free)\b/.test(words)) {
    return item?.store === "shelf" ? [item.id, "ingredients"] : ["ingredients"];
  }
  if (/\b(ingredients|contains|made of|what s in|what is in)\b/.test(words) && item?.store !== "shelf") return ["ingredients"];
  if (containsChicken(words) && (!namedItem || /\b(all|both)\b/.test(words))) {
    return matchingStoreTopics(words, undefined, "foodChicken", "shelfChicken");
  }
  if (item) return [item.id];
  if (placeOrder || /\b(want to order|like to order|can i order|checkout|check out)\b/.test(words)) return ["ordering"];
  if (/\b(shelf collection|sweets|laddu|laddus|chocolate|chocolates|snacks)\b/.test(words)) return ["shelfCatalog"];
  if (/\b(menu|pulav|pulavs|pulao|curries|starters|combos|vegetarian|veg|dish|dishes|fresh food)\b/.test(words)) return ["foodMenu"];
  return [];
}
