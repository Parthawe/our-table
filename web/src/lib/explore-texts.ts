import type { CaptionLang } from "./captions.ts";
import type { MomaWork, Slot } from "./live-types.ts";

// Scene 11 Explore (build board v44): every card speaks the language of the seat it opens on, never the
// language of whoever said the line (instructions Rule 6). Both versions of each text exist before
// anyone taps: the artworks' Marathi comes with Claude's picks, the other texts are translated once
// when the finish opens, and the replay carries both languages here.

export type Versions = Partial<Record<CaptionLang, string>>;
// One piece of text on the explore cards: what was said or written, in the language it was written in,
// plus any versions already known.
export type ExploreText = { key: string; text: string; from: CaptionLang; known?: Versions };

// What to translate when the finish opens: each text into each seat's language it isn't already in.
export function translationJobs(texts: ExploreText[], langs: Record<Slot, CaptionLang>): { key: string; text: string; from: CaptionLang; to: CaptionLang }[] {
  const targets = [...new Set([langs.A, langs.B])];
  return texts.flatMap((item) => item.text.trim()
    ? targets.filter((to) => to !== item.from && !item.known?.[to]?.trim()).map((to) => ({ key: item.key, text: item.text.trim(), from: item.from, to }))
    : []);
}

// The text for a seat's language: a known or translated version, else the words as said.
export const inLang = (item: ExploreText | undefined, lang: CaptionLang, done: Record<string, Versions>): string =>
  !item ? "" : item.from === lang ? item.text : item.known?.[lang] || done[item.key]?.[lang] || item.text;

// Texts known in both languages ahead of time (the replay): what each kept, the ingredient line, the
// foods by component id, and each stored work's links by object number.
export type ExploreDrafts = {
  kept?: Record<Slot, Versions & { en: string }>;
  ingredients?: Versions & { en: string };
  foods?: Record<string, Versions>;
  works?: Record<string, Pick<MomaWork, "linkA" | "linkB" | "why" | "mr">>;
};

// The small fixed labels on the cards. The Marathi and Spanish are drafts for a native speaker to check.
export const EXPLORE_UI: Record<CaptionLang, { plate: string; yours: string; theirs: string; kept: string; youKept: string; theyKept: string; listened: string; untitled: string; next: string }> = {
  en: { plate: "On the plate", yours: "from your story", theirs: "from their story", kept: "What each of you kept", youKept: "You kept", theyKept: "They kept", listened: "Listened.", untitled: "Your dish", next: "Next work" },
  mr: { plate: "ताटात काय आहे", yours: "तुझ्या गोष्टीतून", theirs: "त्यांच्या गोष्टीतून", kept: "तुम्ही दोघांनी काय जपलं", youKept: "तू जपलंस", theyKept: "त्यांनी जपलं", listened: "ऐकलं.", untitled: "तुमची डिश", next: "पुढची कलाकृती" },
  es: { plate: "En el plato", yours: "de tu historia", theirs: "de su historia", kept: "Lo que cada uno guardó", youKept: "Tú guardaste", theyKept: "Guardó", listened: "Escuchó.", untitled: "Su plato", next: "Siguiente obra" },
};

// ---- The replay (Pe’je Maggi) -------------------------------------------------------------------
// With Parth's seat swap (December 3): Seat A is Parth (vegetable Maggi, his mom), reads Marathi; Seat
// B is Alfonssette (her dad's fried coconut fish, his chef dream), reads English.
// MARATHI DRAFTS: every Marathi string below was written for the demo and has not been checked by a
// Marathi speaker. Parth checks them before they ship. The English is the board's source.
export const EXPLORE_REPLAY_LANGS: Record<Slot, CaptionLang> = { A: "mr", B: "en" };
export const EXPLORE_REPLAY_MARATHI_REVIEWED = false;

// The ten painted symbols, at the build board's positions (§2 scene 11), with the line each stands for
// (§3.2, drafts Alfonssette and Parth replace where untrue). `fonsi` symbols are Alfonssette's (B),
// `parth` symbols Parth's (A).
export type ReplaySymbol = { art: string; seat: Slot; word: Versions & { en: string }; line: Versions & { en: string } };
export const REPLAY_EXPLORE_SYMBOLS: ReplaySymbol[] = [
  { art: "ot_symbol_fonsi_chef-hat", seat: "B", word: { en: "chef’s hat", mr: "शेफची टोपी" },
    line: { en: "His dream was to be a chef. He never got the restaurant, so the kitchen at home became it.", mr: "त्यांचं स्वप्न शेफ होण्याचं होतं. रेस्टॉरंट कधी झालं नाही, म्हणून घरचं स्वयंपाकघरच त्यांचं रेस्टॉरंट झालं." } },
  { art: "ot_symbol_fonsi_domino", seat: "B", word: { en: "domino", mr: "डॉमिनो" },
    line: { en: "In the south, after the fish, the men play dominoes on the porch until it’s dark.", mr: "दक्षिणेकडे, मासे खाऊन झाल्यावर पुरुष अंधार पडेपर्यंत ओसरीवर डॉमिनो खेळतात." } },
  { art: "ot_symbol_fonsi_key", seat: "B", word: { en: "key", mr: "किल्ली" },
    line: { en: "The first night in my own apartment I didn’t unpack. I cooked.", mr: "माझ्या स्वतःच्या घरातल्या पहिल्या रात्री मी सामान उघडलं नाही. मी स्वयंपाक केला." } },
  { art: "ot_symbol_fonsi_microphone", seat: "B", word: { en: "microphone", mr: "मायक्रोफोन" },
    line: { en: "I helped my mom start a podcast. She records it at the kitchen table.", mr: "मी आईला पॉडकास्ट सुरू करायला मदत केली. ती स्वयंपाकघरातल्या टेबलावर बसून रेकॉर्ड करते." } },
  { art: "ot_symbol_fonsi_cocoa-pod", seat: "B", word: { en: "cocoa pod", mr: "कोकोचं फळ" },
    line: { en: "I’m making a film about cocoa farms back home. The farmers feed you before they talk to you.", mr: "मी माझ्या देशातल्या कोकोच्या शेतांवर एक फिल्म बनवतेय. तिथले शेतकरी बोलण्याआधी आधी जेवू घालतात." } },
  { art: "ot_symbol_parth_school-bag", seat: "A", word: { en: "school bag", mr: "दप्तर" },
    line: { en: "The Maggi was always after school. Bag on the floor, bowl on the table, ten minutes.", mr: "मॅगी नेहमी शाळेनंतर असायची. दप्तर जमिनीवर, वाटी टेबलावर, दहा मिनिटं." } },
  { art: "ot_symbol_parth_lunchbox", seat: "A", word: { en: "lunchbox", mr: "डबा" },
    line: { en: "She packed the same steel box every day. I only noticed the vegetables once I had to cook for myself.", mr: "ती रोज तोच स्टीलचा डबा भरायची. स्वतःसाठी स्वयंपाक करायला लागल्यावरच मला त्या भाज्या लक्षात आल्या." } },
  { art: "ot_symbol_parth_envelope", seat: "A", word: { en: "envelope", mr: "पाकीट" },
    line: { en: "When the sprint email came I read it twice. I didn’t expect to make something this personal at a sprint.", mr: "स्प्रिंटचा ईमेल आला तेव्हा मी तो दोनदा वाचला. स्प्रिंटमध्ये इतकं वैयक्तिक काहीतरी बनवेन असं वाटलं नव्हतं." } },
  { art: "ot_symbol_parth_train-ticket", seat: "A", word: { en: "train ticket", mr: "ट्रेनचं तिकीट" },
    line: { en: "Every time I go home she makes it the first night. I still keep the ticket from the last trip.", mr: "मी घरी जातो तेव्हा दर वेळी पहिल्या रात्री ती हेच बनवते. मागच्या प्रवासाचं तिकीट मी अजून जपून ठेवलंय." } },
  { art: "ot_symbol_parth_sketchbook", seat: "A", word: { en: "sketchbook", mr: "स्केचबुक" },
    line: { en: "I draw the things I can’t explain. This table started as a sketch of two plates.", mr: "जे मला समजावून सांगता येत नाही ते मी काढतो. हे टेबल दोन ताटांच्या एका स्केचपासून सुरू झालं." } },
];

// What each kept at Q4 (instructions §4, demo lines), with the seats swapped: Parth (A) kept her dad's
// dream; Alfonssette (B) kept his mom's quiet care.
export const REPLAY_KEPT: Record<Slot, Versions & { en: string }> = {
  A: { en: "That her dad gives his family the dream he never got. I want to be that kind of person.", mr: "तिचे बाबा त्यांना न मिळालेलं स्वप्न आपल्या कुटुंबाला देतात. मलाही तसंच माणूस व्हायचंय." },
  B: { en: "That his mom looked after him without ever saying it. Mine does that too. I never noticed.", mr: "त्याच्या आईने कधी न सांगता त्याची काळजी घेतली. माझी आईही तसंच करते. माझ्या कधी लक्षातच आलं नव्हतं." },
};

// The replay plate's foods in Marathi, by component id (lib/replay.ts), and its ingredient line.
export const REPLAY_FOODS: Record<string, Versions> = {
  "crisp-fish": { mr: "कुरकुरीत मासा" }, sauce: { mr: "नारळ-टोमॅटोचा रस्सा" }, maggi: { mr: "भाज्यांची मॅगी" }, peas: { mr: "मटार" },
};
export const REPLAY_INGREDIENTS: Versions & { en: string } = {
  en: "crisp fish · coconut-tomato sauce · vegetable Maggi · peas",
  mr: "कुरकुरीत मासा · नारळ-टोमॅटोचा रस्सा · भाज्यांची मॅगी · मटार",
};

// The replay's three stored works (fixtures/public/moma-snapshot.json), linked to the two stories in
// the shape Claude returns for a live table (§3.3). Each detail in a work comes from its catalogue
// entry (title, medium, year), never from what the picture is guessed to show. Each why tells one
// well-documented fact from the artist's life beside the pair's stories (Commercial Cut: "the artists
// were sharing stories too"). The Marathi whys are drafts for Parth to check.
type Links = Pick<MomaWork, "linkA" | "linkB" | "why" | "mr">;
export const REPLAY_WORK_LINKS: Record<string, Links> = {
  // Olalekan Jeyifous, Made With Love: Noodles, 2019, digital drawing
  "7.2024.13": {
    linkA: { detailInWork: "“Made With Love” in its name", detailInStory: "his mom hid peas and carrots in his Maggi", label: "Made with love: a mother’s Maggi, peas hidden in" },
    linkB: { detailInWork: "noodles", detailInStory: "her dad’s fried fish now lies on the Maggi", label: "Her father’s fish now sits on these noodles" },
    why: "Olalekan Jeyifous, born in Nigeria and working in Brooklyn, calls these noodles made with love: the same love as a mother’s hidden peas.",
    mr: { title: "मेड विथ लव्ह: नूडल्स", labelA: "प्रेमाने बनवलेलं: आईची मॅगी, आत लपवलेले मटार", labelB: "तिच्या बाबांचा मासा आता या नूडल्सवर",
      why: "नायजेरियात जन्मलेले आणि ब्रुकलिनमध्ये काम करणारे ओलालेकन जेइफस या नूडल्सना प्रेमाने बनवलेलं म्हणतात: आईने लपवलेल्या मटारांसारखंच प्रेम." },
  },
  // Andy Warhol, Heinz Tomato Ketchup Box [Prototype], 1963–64, synthetic polymer paint and silkscreen ink on wood
  "527.1998": {
    linkA: { detailInWork: "a box of a shop-bought food", detailInStory: "a packet of Maggi his mom made healthy", label: "A shop-bought staple, made his own by his mother" },
    linkB: { detailInWork: "tomato", detailInStory: "her dad’s fish in tomato and coconut", label: "Tomato: the base of her father’s coconut sauce" },
    why: "Andy Warhol, an immigrants’ son, said he ate the same lunch for twenty years: the same comfort these two parents cooked.",
    mr: { title: "हाइन्झ टोमॅटो केचप बॉक्स [प्रोटोटाइप]", labelA: "दुकानातली रोजची वस्तू, आईने आपलीशी केलेली", labelB: "टोमॅटो: तिच्या बाबांच्या नारळाच्या रश्श्याचा पाया",
      why: "स्थलांतरितांचा मुलगा अँडी वॉरहोल म्हणायचा की तो वीस वर्षं रोज तेच जेवण जेवला: या दोन पालकांनी शिजवलेला तोच आधार." },
  },
  // Jean Painlevé, Mouth of a Fish, 1930, gelatin silver print
  "1772.2001": {
    linkA: { detailInWork: "a photograph taken close up", detailInStory: "the peas and carrots his mom slipped into the bowl", label: "Looking closely: the peas a mother slipped in" },
    linkB: { detailInWork: "a fish", detailInStory: "her dad’s fried fish", label: "A fish up close, like her father’s fried fish" },
    why: "Jean Painlevé, a prime minister’s son, spent his life filming sea creatures up close: his own dream, like her father’s kitchen.",
    mr: { title: "माशाचं तोंड", labelA: "जवळून पाहणं: आईने गुपचूप घातलेले मटार", labelB: "जवळून पाहिलेला मासा, तिच्या बाबांच्या तळलेल्या माशासारखा",
      why: "पंतप्रधानांचा मुलगा जॉं पँलेव्हे आयुष्यभर समुद्री जीव जवळून चित्रित करत राहिला: त्याचं स्वतःचं स्वप्न, तिच्या बाबांच्या स्वयंपाकघरासारखं." },
  },
};

// The replay's works since December 4 (replay-works.ts). Seat A is Parth (his mom's Maggi, a ticket home
// his mom doesn't know about); seat B is Alfonssette (her dad's fried fish, his dream to be a chef, the
// first thing she cooked in her own apartment). Each why tells one documented fact about who made the
// work, in three parts (Parth's art-connection rule, Dec 16): what one of them said, quoted or closely
// paraphrased; the work's exact title, year and medium with one concrete visual detail (seen in MoMA's
// image); one documented fact about the artist and how it mirrors what was said. English is read by
// Alfonssette (seat B) and Marathi by Parth (seat A), so each says "you" to its reader.
// Each arrow's label starts with the artist or the work, then the person's matching detail (the artist's
// story is like theirs, never theirs inside the work),
// The Marathi is a draft for Parth to check.
Object.assign(REPLAY_WORK_LINKS, {
  // Carolina Caycedo, Spiral for Shared Dreams, 2022. MoMA's page: made with four fishing collectives from
  // Mexico; one cooperative was founded by a member's mother and grandmothers. Medium as MoMA gives it.
  "770.2022": {
    linkA: { detailInWork: "“Shared Dreams” in its name", detailInStory: "his ticket home, a surprise for his mom", label: "Caycedo shared dreams with fishing families, like his dream of going home" },
    linkB: { detailInWork: "fishing nets, in its description", detailInStory: "her dad’s fried fish and his dream of cooking", label: "Their nets carry a family craft, like her father’s fish" },
    why: "You said your dad’s dream was to be a chef. Spiral for Shared Dreams (2022, nylon, polypropylene, hemp, dye and metal) hangs a red net open like a bell. Caycedo made it with fishing families who pass their craft down, like your dad’s fish.",
    mr: { title: "सामायिक स्वप्नांसाठी सर्पिल", labelA: "कायसेदोने मासेमारी कुटुंबांसोबत स्वप्नं वाटली, त्याच्या घरी जाण्याच्या स्वप्नासारखी", labelB: "त्यांच्या जाळ्यांत घराण्याची कला आहे, तिच्या बाबांच्या माशासारखी",
      why: "ती म्हणाली, तिच्या बाबांचं स्वप्न शेफ होण्याचं होतं. ‘स्पायरल फॉर शेअर्ड ड्रीम्स’ (2022, नायलॉन, पॉलिप्रॉपिलीन, हेम्प, रंग आणि धातू) मध्ये एक लाल जाळं घंटेसारखं उघडं लटकतं. कायसेदोने ते मासेमारी कुटुंबांसोबत बनवलं, जी आपली कला पुढच्या पिढीला देतात, तिच्या बाबांच्या माशासारखी." },
  },
  // Plastic Food "Soba Noodles", c. 1975, made in Kappabashi, Tokyo's street of kitchen and restaurant suppliers.
  "SC6.1977.7": {
    linkA: { detailInWork: "noodles", detailInStory: "his mom’s vegetable Maggi", label: "A Kappabashi workshop shows every noodle; his mom hid peas in his Maggi" },
    linkB: { detailInWork: "plastic food, made in Kappabashi for restaurants", detailInStory: "her dad’s dream to be a chef", label: "Made for a restaurant window, the chef’s life her father dreamed of" },
    why: "He said his mom hid peas and carrots in his Maggi. Plastic Food “Soba Noodles” (c. 1975, plastic) holds noodles mid-air on chopsticks. A Tokyo workshop in Kappabashi made it for a restaurant window, to show the dish; his mom hid what was in hers.",
    mr: { title: "प्लास्टिकचं अन्न “सोबा नूडल्स”", labelA: "कप्पाबाशीचा कारखाना प्रत्येक नूडल दाखवतो; त्याच्या आईने मॅगीत मटार लपवले", labelB: "रेस्टॉरंटच्या खिडकीसाठी बनवलेलं, तिच्या बाबांनी स्वप्न पाहिलेलं शेफचं आयुष्य",
      why: "तू म्हणालास, तुझी आई मॅगीत मटार आणि गाजर लपवायची. ‘सोबा नूडल्स’ (सुमारे 1975, प्लास्टिक) मध्ये चॉपस्टिक्स नूडल्स हवेत धरून ठेवतात. टोकियोच्या कप्पाबाशीतल्या कारखान्याने ते रेस्टॉरंटच्या खिडकीसाठी बनवलं, पदार्थ दाखवण्यासाठी; तुझ्या आईने आत काय आहे ते लपवलं." },
  },
  // Louise Bourgeois, Overseas Letter, 1943–45, lithograph. She moved from Paris to New York in 1938. MoMA's
// catalogue gives it the other title "Mother and Two Children; 63 Park".
  "241.1992": {
    linkA: { detailInWork: "“Letter” in its name", detailInStory: "the ticket home his mom doesn’t know about yet", label: "Bourgeois’s family was an ocean away, like the mother he’ll surprise" },
    linkB: { detailInWork: "Bourgeois grew up in her parents’ tapestry workshop", detailInStory: "her dad’s fried fish, cooked at home", label: "Bourgeois grew up in her parents’ workshop, like her father’s kitchen" },
    why: "He said he just booked a ticket home, and his mom doesn’t know yet. Overseas Letter (1943–45, lithograph) shows a mother and children at a table in a dark room, lit by one window. Bourgeois made it in wartime New York, an ocean from home.",
    mr: { title: "परदेशी पत्र", labelA: "बूर्ज्वांचं कुटुंब समुद्रापलीकडे होतं, तो सरप्राईज देणार असलेल्या आईसारखं", labelB: "बूर्ज्वा आई-वडिलांच्या कारखान्यात वाढल्या, तिच्या बाबांच्या स्वयंपाकघरासारखं",
      why: "तू म्हणालास, तू घरी जायचं तिकीट काढलंस आणि आईला अजून माहीत नाही. ‘ओव्हरसीज लेटर’ (1943–45, लिथोग्राफ) मध्ये अंधाऱ्या खोलीत एकाच खिडकीच्या उजेडात एक आई आणि मुलं टेबलापाशी बसली आहेत. बूर्ज्वांनी ते युद्धकाळात न्यूयॉर्कमध्ये बनवलं, घरापासून समुद्रापलीकडे." },
  },
} satisfies Record<string, Links>);

export const REPLAY_DRAFTS: ExploreDrafts = { kept: REPLAY_KEPT, ingredients: REPLAY_INGREDIENTS, foods: REPLAY_FOODS, works: REPLAY_WORK_LINKS };
