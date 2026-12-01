import type { LangCode } from "./languages";

/** The few fixed words a customer site shows itself (everything else is the owner's content). */
export type SiteLabels = {
  hello: string;
  call: string;
  directions: string;
  closed: string;
  askDates: string;
  getInTouch: string;
  about: string;
  aboutPortfolio: string;
  services: string;
  menu: string;
  gallery: string;
  rooms: string;
  contact: string;
  faq: string;
  hours: string;
  hiddenNote: string;
};

const en: SiteLabels = { hello: "Hi", call: "Call", directions: "Directions", closed: "Closed", askDates: "Ask about dates", getInTouch: "Get in touch", about: "Our story", aboutPortfolio: "About", services: "What we offer", menu: "Menu", gallery: "Gallery", rooms: "Stay", contact: "Visit", faq: "FAQ", hours: "Timings", hiddenNote: "Hidden — only you can see this" };

export const SITE_LABELS: Record<LangCode, SiteLabels> = {
  en,
  hi: { hello: "नमस्ते", call: "कॉल करें", directions: "रास्ता देखें", closed: "बंद", askDates: "तारीख़ें पूछें", getInTouch: "संपर्क करें", about: "हमारी कहानी", aboutPortfolio: "परिचय", services: "हम क्या देते हैं", menu: "मेन्यू", gallery: "गैलरी", rooms: "कमरे", contact: "पता", faq: "सवाल-जवाब", hours: "समय", hiddenNote: "छिपा हुआ — सिर्फ़ आपको दिखता है" },
  mr: { hello: "नमस्कार", call: "कॉल करा", directions: "रस्ता पहा", closed: "बंद", askDates: "तारखा विचारा", getInTouch: "संपर्क साधा", about: "आमची गोष्ट", aboutPortfolio: "परिचय", services: "आम्ही काय देतो", menu: "मेनू", gallery: "गॅलरी", rooms: "खोल्या", contact: "पत्ता", faq: "प्रश्नोत्तरे", hours: "वेळ", hiddenNote: "लपवलेले — फक्त तुम्हाला दिसते" },
  gu: { hello: "નમસ્તે", call: "કૉલ કરો", directions: "રસ્તો જુઓ", closed: "બંધ", askDates: "તારીખ પૂછો", getInTouch: "સંપર્ક કરો", about: "અમારી વાર્તા", aboutPortfolio: "પરિચય", services: "અમે શું આપીએ છીએ", menu: "મેનુ", gallery: "ગેલેરી", rooms: "રૂમ", contact: "સરનામું", faq: "પ્રશ્નો-જવાબ", hours: "સમય", hiddenNote: "છુપાયેલું — ફક્ત તમને દેખાય છે" },
  bn: { hello: "নমস্কার", call: "ফোন করুন", directions: "রাস্তা দেখুন", closed: "বন্ধ", askDates: "তারিখ জিজ্ঞাসা করুন", getInTouch: "যোগাযোগ করুন", about: "আমাদের গল্প", aboutPortfolio: "পরিচয়", services: "আমরা কী দিই", menu: "মেনু", gallery: "গ্যালারি", rooms: "ঘর", contact: "ঠিকানা", faq: "প্রশ্ন-উত্তর", hours: "সময়", hiddenNote: "লুকানো — শুধু আপনি দেখতে পান" },
  ta: { hello: "வணக்கம்", call: "அழைக்க", directions: "வழி பார்க்க", closed: "மூடப்பட்டது", askDates: "தேதிகளை கேளுங்கள்", getInTouch: "தொடர்பு கொள்ள", about: "எங்கள் கதை", aboutPortfolio: "அறிமுகம்", services: "நாங்கள் தருவது", menu: "மெனு", gallery: "படங்கள்", rooms: "அறைகள்", contact: "முகவரி", faq: "கேள்வி-பதில்", hours: "நேரம்", hiddenNote: "மறைக்கப்பட்டது — உங்களுக்கு மட்டும் தெரியும்" },
  te: { hello: "నమస్తే", call: "కాల్ చేయండి", directions: "దారి చూడండి", closed: "మూసివేయబడింది", askDates: "తేదీలు అడగండి", getInTouch: "సంప్రదించండి", about: "మా కథ", aboutPortfolio: "పరిచయం", services: "మేము అందించేవి", menu: "మెనూ", gallery: "గ్యాలరీ", rooms: "గదులు", contact: "చిరునామా", faq: "ప్రశ్నలు-జవాబులు", hours: "సమయం", hiddenNote: "దాచబడింది — మీకు మాత్రమే కనిపిస్తుంది" },
  kn: { hello: "ನಮಸ್ಕಾರ", call: "ಕರೆ ಮಾಡಿ", directions: "ದಾರಿ ನೋಡಿ", closed: "ಮುಚ್ಚಿದೆ", askDates: "ದಿನಾಂಕ ಕೇಳಿ", getInTouch: "ಸಂಪರ್ಕಿಸಿ", about: "ನಮ್ಮ ಕಥೆ", aboutPortfolio: "ಪರಿಚಯ", services: "ನಾವು ನೀಡುವುದು", menu: "ಮೆನು", gallery: "ಗ್ಯಾಲರಿ", rooms: "ಕೊಠಡಿಗಳು", contact: "ವಿಳಾಸ", faq: "ಪ್ರಶ್ನೆ-ಉತ್ತರ", hours: "ಸಮಯ", hiddenNote: "ಮರೆಮಾಡಲಾಗಿದೆ — ನಿಮಗೆ ಮಾತ್ರ ಕಾಣುತ್ತದೆ" },
  ml: { hello: "നമസ്കാരം", call: "വിളിക്കൂ", directions: "വഴി കാണുക", closed: "അടച്ചിരിക്കുന്നു", askDates: "തീയതികൾ ചോദിക്കൂ", getInTouch: "ബന്ധപ്പെടുക", about: "ഞങ്ങളുടെ കഥ", aboutPortfolio: "പരിചയം", services: "ഞങ്ങൾ നൽകുന്നത്", menu: "മെനു", gallery: "ഗാലറി", rooms: "മുറികൾ", contact: "വിലാസം", faq: "ചോദ്യോത്തരങ്ങൾ", hours: "സമയം", hiddenNote: "മറച്ചത് — നിങ്ങൾക്ക് മാത്രം കാണാം" },
  pa: { hello: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", call: "ਕਾਲ ਕਰੋ", directions: "ਰਸਤਾ ਵੇਖੋ", closed: "ਬੰਦ", askDates: "ਤਾਰੀਖਾਂ ਪੁੱਛੋ", getInTouch: "ਸੰਪਰਕ ਕਰੋ", about: "ਸਾਡੀ ਕਹਾਣੀ", aboutPortfolio: "ਜਾਣ-ਪਛਾਣ", services: "ਅਸੀਂ ਕੀ ਦਿੰਦੇ ਹਾਂ", menu: "ਮੀਨੂ", gallery: "ਗੈਲਰੀ", rooms: "ਕਮਰੇ", contact: "ਪਤਾ", faq: "ਸਵਾਲ-ਜਵਾਬ", hours: "ਸਮਾਂ", hiddenNote: "ਲੁਕਿਆ ਹੋਇਆ — ਸਿਰਫ਼ ਤੁਹਾਨੂੰ ਦਿਖਦਾ ਹੈ" },
};

export function labelsFor(lang: LangCode | undefined): SiteLabels {
  return SITE_LABELS[lang ?? "en"] ?? en;
}
