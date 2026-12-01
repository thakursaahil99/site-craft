import { parseSiteContent, type SiteContent } from "./schema";
import type { TemplateId } from "./templates";

export type SampleSite = { slug: string; templateId: TemplateId; label: string; content: SiteContent };

/** Hard-coded showcase sites (one per template). Rendered at /s/<slug> and on the landing page. */
const raw: Array<{ slug: string; templateId: TemplateId; label: string; content: unknown }> = [
  {
    slug: "little-daylight",
    templateId: "cafe",
    label: "Neighbourhood café",
    content: {
      meta: { title: "Little Daylight — Coffee & Bakes, Indiranagar", description: "A sunny neighbourhood café in Indiranagar for slow mornings, filter coffee and fresh bakes.", lang: "en" },
      theme: { primary: "#5b3a29", accent: "#e9a23b", font: "serif", style: "warm" },
      translations: {
        hi: {
          at: "2026-12-01T00:00:00.000Z",
          content: {
            meta: { title: "लिटिल डेलाइट — कॉफ़ी और बेक्स, इंदिरानगर", description: "इंदिरानगर का धूप भरा कैफ़े — धीमी सुबहों, फ़िल्टर कॉफ़ी और ताज़ा बेक्स के लिए।" },
            business: { tagline: "अच्छी कॉफ़ी। ताज़ा बेक्स। आपके दिन में एक छोटा-सा ठहराव।", address: "12वीं मेन, इंदिरानगर, बेंगलुरु", hours: [{ day: "सोम – शुक्र", open: "सुबह 8:00", close: "रात 9:00" }, { day: "शनि – रवि", open: "सुबह 9:00", close: "रात 10:00" }] },
            sections: [
              { id: "home", type: "hero", heading: "आपके दिन में थोड़ी और रोशनी।", subheading: "इंदिरानगर में फ़िल्टर कॉफ़ी, गरमा-गरम बेक्स और खिड़की के पास धूप वाली सीट।", buttonLabel: "मेन्यू देखें" },
              { id: "story", type: "about", heading: "धीरे बना, दिल से परोसा", body: "हम छोटे बैच में कॉफ़ी रोस्ट करते हैं, हर सुबह बेक करते हैं और म्यूज़िक धीमा रखते हैं। एक किताब, एक दोस्त या बस ख़ुद के साथ आइए — खिड़की के पास हमेशा एक सीट है।" },
              { id: "menu", type: "menu", heading: "हमारे काउंटर से", categories: [
                { name: "कॉफ़ी", items: [{ name: "फ़िल्टर कॉफ़ी", description: "हमारा हाउस ब्लेंड, दक्षिण भारतीय अंदाज़ में।" }, { name: "कैपुचीनो", description: "डबल शॉट, मलाईदार दूध।" }, { name: "कोल्ड ब्रू टॉनिक", description: "धीरे भिगोई, फ़िज़ी और ताज़ा।" }] },
                { name: "ओवन से ताज़ा", items: [{ name: "इलायची बन", description: "मुलायम, ख़ुशबूदार, सुबह 7 बजे बेक किया हुआ।" }, { name: "चिकन पफ़", description: "परतदार पेस्ट्री, मसालेदार भरावन।" }, { name: "बनाना वॉलनट लोफ़", description: "मोटा स्लाइस, हल्का टोस्ट किया हुआ।" }] },
              ] },
              { id: "timings", type: "hours", heading: "कभी भी आइए" },
              { id: "chat", type: "cta", heading: "छोटी पार्टी की योजना है?", body: "हम 20 लोगों तक के जन्मदिन और बुक क्लब होस्ट करते हैं।", buttonLabel: "WhatsApp पर बात करें" },
              { id: "faq", type: "faq", heading: "जानने लायक बातें", items: [{ question: "क्या Wi-Fi है?", answer: "हाँ, सबके लिए मुफ़्त Wi-Fi। पासवर्ड हमसे पूछ लीजिए।" }, { question: "क्या पालतू जानवर आ सकते हैं?", answer: "आराम से बैठने वाले कुत्तों का बाहर की सीटिंग में स्वागत है।" }] },
              { id: "contact", type: "contact", heading: "आइए, नमस्ते कहिए" },
            ],
          },
        },
      },
      business: {
        name: "Little Daylight",
        type: "cafe",
        tagline: "Good coffee. Fresh bakes. A little pause in your day.",
        phone: "+91 98765 43210",
        whatsapp: "+91 98765 43210",
        address: "12th Main, Indiranagar, Bengaluru",
        mapsUrl: "https://maps.google.com/?q=Indiranagar+Bengaluru",
        hours: [
          { day: "Mon – Fri", open: "8:00 am", close: "9:00 pm" },
          { day: "Sat – Sun", open: "9:00 am", close: "10:00 pm" },
        ],
      },
      sections: [
        { id: "home", type: "hero", heading: "A little more light in your day.", subheading: "Filter coffee, warm bakes and a sunny window seat in Indiranagar.", buttonLabel: "See the menu", buttonHref: "#menu" },
        { id: "story", type: "about", heading: "Made slowly, shared gladly", body: "We roast in small batches, bake every morning and keep the music low. Bring a book, a friend or just yourself — there's always a seat by the window." },
        {
          id: "menu",
          type: "menu",
          heading: "From our counter",
          categories: [
            { name: "Coffee", items: [
              { name: "Filter kaapi", description: "Our house blend, brewed the South Indian way.", price: "₹90", veg: true },
              { name: "Cappuccino", description: "Double shot, silky milk.", price: "₹160", veg: true },
              { name: "Cold brew tonic", description: "Slow-steeped, fizzy, bright.", price: "₹210", veg: true },
            ] },
            { name: "From the oven", items: [
              { name: "Cardamom bun", description: "Soft, fragrant, baked at 7 am.", price: "₹120", veg: true },
              { name: "Chicken puff", description: "Flaky pastry, spiced filling.", price: "₹110", veg: false },
              { name: "Banana walnut loaf", description: "A thick slice, lightly toasted.", price: "₹140", veg: true },
            ] },
          ],
        },
        { id: "timings", type: "hours", heading: "Drop by anytime" },
        { id: "chat", type: "cta", heading: "Planning a small party?", body: "We host birthdays and book clubs for up to 20 people.", buttonLabel: "Chat on WhatsApp", action: "whatsapp" },
        { id: "faq", type: "faq", heading: "Good to know", items: [
          { question: "Do you have Wi-Fi?", answer: "Yes, free Wi-Fi for everyone. Ask us for the password." },
          { question: "Are pets allowed?", answer: "Well-behaved dogs are welcome in the outdoor seating." },
        ] },
        { id: "contact", type: "contact", heading: "Come say hello" },
      ],
    },
  },
  {
    slug: "aranya-retreat",
    templateId: "stay",
    label: "Homestay in the hills",
    content: {
      meta: { title: "Aranya Retreat — A quiet homestay in Coorg", description: "A calm family homestay among coffee estates near Madikeri, Coorg.", lang: "en" },
      theme: { primary: "#2f5d50", accent: "#d9a65b", font: "serif", style: "minimal" },
      business: {
        name: "Aranya Retreat",
        type: "stay",
        tagline: "A quiet stay among the coffee hills.",
        phone: "+91 91234 56780",
        whatsapp: "+91 91234 56780",
        email: "stay@aranya.example",
        address: "Galibeedu Road, Madikeri, Coorg, Karnataka",
        mapsUrl: "https://maps.google.com/?q=Madikeri+Coorg",
        hours: [{ day: "Check-in", open: "12:00 pm", close: "" }, { day: "Check-out", open: "11:00 am", close: "" }],
      },
      sections: [
        { id: "home", type: "hero", heading: "Find your way back to quiet.", subheading: "A family homestay on a working coffee estate, 15 minutes from Madikeri.", buttonLabel: "View rooms", buttonHref: "#rooms" },
        { id: "story", type: "about", heading: "Room to breathe", body: "Wake up to birdsong and mist over the estate. Walk the coffee trails, eat home-cooked Kodava meals, and let the afternoon take its time." },
        { id: "rooms", type: "rooms", heading: "Stay with us", items: [
          { name: "Garden Room", description: "Airy room opening onto the flower garden.", price: "₹3,800 / night", amenities: ["2 guests", "Breakfast", "Hot water"] },
          { name: "Estate Cottage", description: "Private cottage with a verandah facing the hills.", price: "₹5,600 / night", amenities: ["4 guests", "All meals", "Bonfire"] },
        ] },
        { id: "experiences", type: "services", heading: "Things to do", items: [
          { name: "Plantation walk", description: "A morning walk through coffee and pepper with our family." },
          { name: "Kodava kitchen", description: "Learn to make pandi curry and akki roti." },
          { name: "Waterfall trips", description: "We'll help plan visits to Abbey and Mallalli falls." },
        ] },
        { id: "faq", type: "faq", heading: "Before you come", items: [
          { question: "How do I reach you?", answer: "We're 15 minutes from Madikeri town. We share a map pin when you book." },
          { question: "Is there parking?", answer: "Yes, free parking inside the estate." },
        ] },
        { id: "book", type: "cta", heading: "Ask us about your dates", buttonLabel: "Message on WhatsApp", action: "whatsapp" },
        { id: "contact", type: "contact", heading: "Plan your stay" },
      ],
    },
  },
  {
    slug: "mira-sen-studio",
    templateId: "portfolio",
    label: "Independent ceramicist",
    content: {
      meta: { title: "Mira Sen Studio — Handmade ceramics, Pune", description: "Small-batch, wheel-thrown ceramics and pottery workshops in Pune.", lang: "en" },
      theme: { primary: "#1f1d2b", accent: "#ff6b4a", font: "sans", style: "bold" },
      business: {
        name: "Mira Sen Studio",
        type: "portfolio",
        tagline: "Objects for everyday rituals.",
        email: "hello@mirasen.example",
        whatsapp: "+91 99887 76655",
        address: "Koregaon Park, Pune",
      },
      sections: [
        { id: "home", type: "hero", heading: "Made by hand. Made to be held.", subheading: "Small-batch ceramics thrown, glazed and fired in my Pune studio.", buttonLabel: "See what I make", buttonHref: "#work" },
        { id: "about", type: "about", heading: "Useful things, with a little soul", body: "I'm Mira. I make cups, bowls and planters that feel good in the hand and get better with use. Every piece is one of a kind." },
        { id: "work", type: "services", heading: "What I make", items: [
          { name: "Everyday tableware", description: "Cups, plates and bowls in small batches.", price: "From ₹650" },
          { name: "Custom orders", description: "Sets for cafés, restaurants and weddings." },
          { name: "Weekend workshops", description: "Three hours on the wheel, all materials included.", price: "₹2,500" },
        ] },
        { id: "collab", type: "cta", heading: "Have a project in mind?", body: "I take a few custom orders every month.", buttonLabel: "Start a conversation", action: "whatsapp" },
        { id: "contact", type: "contact", heading: "Let's make something" },
      ],
    },
  },
];

export const SAMPLE_SITES: SampleSite[] = raw.map((site) => ({ ...site, content: parseSiteContent(site.content) }));

export function getSampleSite(slug: string) {
  return SAMPLE_SITES.find((site) => site.slug === slug) ?? null;
}
