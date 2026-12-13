export const CHAT_QUESTION_LIMIT = 400;
export const CHAT_REPLY_LIMIT = 560;
export const CHAT_HISTORY_LIMIT = 16;
export const CHAT_LANGUAGES = ["en", "te", "hi"] as const;
export type ChatLanguage = (typeof CHAT_LANGUAGES)[number];

export const CHAT_COPY = {
  en: {
    name: "English", intro: "Hi, I’m Chitti, your little helper at Bhagi’s Kitchen. What are you craving?",
    placeholder: "Ask Chitti…", thinking: "Chitti is thinking…", more: "Show all items",
    privacy: "Keep personal and payment details out of chat.",
    connection: "I couldn’t connect. Try again or ask the kitchen.", rate: "Give me a minute, then try again.",
    contact: "Contact the kitchen", unknown: "I don’t have that detail handy. The kitchen team can check for you.",
    unavailable: "My kitchen timer beat me! Try again in a moment or ask the kitchen.",
    offTopic: "My apron comes with Bhagi’s Kitchen know-how. Ask me about the menu, offers or delivery!",
  },
  te: {
    name: "తెలుగు", intro: "నమస్తే! నేను చిట్టి, భాగీస్ కిచెన్‌లో మీ చిన్న సహాయకుడిని. ఈరోజు ఏం తినాలనిపిస్తోంది?",
    placeholder: "చిట్టిని అడగండి…", thinking: "చిట్టి ఆలోచిస్తోంది…", more: "అన్ని ఐటమ్స్ చూడండి",
    privacy: "వ్యక్తిగత వివరాలు, చెల్లింపు వివరాలు చాట్‌లో పంపవద్దు.",
    connection: "కనెక్ట్ కాలేకపోయాను. మళ్లీ ప్రయత్నించండి లేదా కిచెన్ టీమ్‌ని అడగండి.", rate: "ఒక్క నిమిషం ఆగి మళ్లీ ప్రయత్నించండి.",
    contact: "కిచెన్ టీమ్‌ని సంప్రదించండి", unknown: "ఆ వివరాలు నా దగ్గర లేవు. మన కిచెన్ టీమ్‌ని అడగండి.",
    unavailable: "నా కిచెన్ టైమర్ ముందే మోగింది! కాసేపటికి మళ్లీ అడగండి లేదా కిచెన్ టీమ్‌ని సంప్రదించండి.",
    offTopic: "నాకు భాగీస్ కిచెన్ సంగతులు బాగా తెలుసు! మెనూ, ఆఫర్లు లేదా డెలివరీ గురించి అడగండి.",
  },
  hi: {
    name: "हिन्दी", intro: "नमस्ते! मैं चिट्टी, भागीज़ किचन का छोटा सा मददगार। आज क्या खाने का मन है?",
    placeholder: "चिट्टी से पूछें…", thinking: "चिट्टी सोच रहा है…", more: "सभी आइटम देखें",
    privacy: "अपनी निजी या भुगतान की जानकारी चैट में साझा न करें।",
    connection: "कनेक्शन नहीं हो पाया। फिर कोशिश करें या किचन टीम से पूछें।", rate: "एक मिनट रुककर फिर कोशिश करें।",
    contact: "किचन टीम से संपर्क करें", unknown: "यह जानकारी मेरे पास नहीं है। किचन टीम आपके लिए पता कर सकती है।",
    unavailable: "मेरा किचन टाइमर पहले बज गया! थोड़ी देर में फिर पूछें या किचन टीम से संपर्क करें।",
    offTopic: "मुझे भागीज़ किचन की दुनिया खूब पता है! मेन्यू, ऑफ़र या डिलीवरी के बारे में पूछें।",
  },
} as const;

export function boundedChatHistory<T>(turns: T[]): T[] {
  return turns.length <= CHAT_HISTORY_LIMIT ? turns : [...turns.slice(0, 2), ...turns.slice(-(CHAT_HISTORY_LIMIT - 2))];
}

export type StoreChatReply = {
  text: string;
  links: { label: string; href: string; group?: string }[];
  sources?: string[];
};
