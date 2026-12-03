// Line doodles for the things people most often mention, in a 100 by 100 box. Claude chooses the
// words; when its own drawing doesn't pass the checks (too many strokes, too long, outside the box),
// the table draws the word from this set instead. Each entry lists the words it stands for. Each is
// drawn to be named at a glance at 60 pixels: the thing's outline in its own proportions, then the
// one or two details that make it that thing (a house's door and window, a bike's wheels and bars),
// in one to four pen strokes. These are the table's own, so they aren't held to cleanPath's limits.

const doodles: [string[], string][] = [
  [["house", "home", "building", "rooftop", "roof", "flat", "apartment", "city", "town", "village", "place", "space", "room", "neighbourhood", "neighborhood"], "M10 50 L50 14 L63 26 L63 16 L72 16 L72 34 L90 50 M18 43 L18 88 L40 88 L40 64 L56 64 L56 88 L82 88 L82 43 M63 55 L74 55 L74 66 L63 66 Z"],
  [["sun", "sunny", "morning", "summer", "sunshine"], "M34 50 Q34 34 50 34 Q66 34 66 50 Q66 66 50 66 Q34 66 34 50 M50 6 L56.5 25.9 L72 11.9 L67.7 32.3 L88.1 28 L74.1 43.5 L94 50 L74.1 56.5 L88.1 72 L67.7 67.7 L72 88.1 L56.5 74.1 L50 94 L43.5 74.1 L28 88.1 L32.3 67.7 L11.9 72 L25.9 56.5 L6 50 L25.9 43.5 L11.9 28 L32.3 32.3 L28 11.9 L43.5 25.9 Z"],
  [["moon", "night", "midnight"], "M60 15 Q25 25 30 60 Q40 88 75 82 Q45 75 42 48 Q42 25 60 15"],
  [["star", "stars"], "M50 10 L61 38 L92 38 L67 57 L77 88 L50 69 L23 88 L33 57 L8 38 L39 38 Z"],
  [["cloud", "sky", "weather"], "M20 70 Q8 70 10 56 Q12 44 26 46 Q28 26 48 28 Q64 18 74 36 Q92 36 90 54 Q90 70 74 70 Z"],
  [["rain", "rainy", "storm", "monsoon"], "M24 54 Q10 54 12 42 Q14 30 28 32 Q32 16 50 18 Q66 12 74 28 Q90 28 90 42 Q88 54 76 54 Z M32 64 L26 80 M52 64 L46 80 M72 64 L66 80"],
  [["umbrella"], "M10 52 Q14 16 50 14 Q86 16 90 52 Q80 44 70 52 Q60 44 50 52 Q40 44 30 52 Q20 44 10 52 Z M50 14 L50 8 M50 52 L50 82 Q50 92 41 90 Q35 88 36 82"],
  [["tree", "park", "garden", "forest", "woods", "yard"], "M44 92 L46 64 Q30 68 22 56 Q12 42 26 32 Q28 12 48 14 Q62 4 74 18 Q92 22 86 40 Q94 58 76 64 Q64 68 54 64 L56 92 M50 64 L50 52 L42 44 M50 52 L60 42"],
  [["flower", "flowers", "rose", "plant", "plants"], "M50 34 Q37.3 13.6 50 14 Q62.7 13.6 50 34 Q65.4 15.6 69 27.8 Q73.3 39.8 50 34 Q72.3 43 61.8 50.2 Q51.7 57.9 50 34 Q48.3 57.9 38.2 50.2 Q27.7 43 50 34 Q26.7 39.8 31 27.8 Q34.6 15.6 50 34 L50 94 M50 78 Q62 62 74 66 Q66 80 50 78"],
  [["mountain", "mountains", "hill", "hills"], "M4 86 L36 28 L50 50 L64 30 L96 86 Z M27 44 L32 49 L37 43 L42 49 L46 44"],
  [["beach", "sea", "ocean", "coast", "shore", "island", "bay", "seaside"], "M58 26 Q58 14 70 14 Q82 14 82 26 Q82 38 70 38 Q58 38 58 26 M6 58 Q16 48 26 58 Q36 68 46 58 Q56 48 66 58 Q76 68 86 58 Q90 54 94 56 M6 80 Q16 70 26 80 Q36 90 46 80 Q56 70 66 80 Q76 90 86 80 Q90 76 94 78"],
  [["river", "wave", "waves", "lake", "water", "pool", "harbour", "harbor", "swim", "swimming", "stream"], "M6 40 Q16 30 26 40 Q36 50 46 40 Q56 30 66 40 Q76 50 86 40 Q90 36 94 38 M6 62 Q16 52 26 62 Q36 72 46 62 Q56 52 66 62 Q76 72 86 62 Q90 58 94 60"],
  [["boat", "ship", "ferry"], "M10 60 L90 60 L75 80 L25 80 Z L50 60 L50 15 L80 50 L50 50"],
  [["bike", "bicycle", "cycle", "cycling"], "M9 66 Q9 51 24 51 Q39 51 39 66 Q39 81 24 81 Q9 81 9 66 M61 66 Q61 51 76 51 Q91 51 91 66 Q91 81 76 81 Q61 81 61 66 M30 34 L44 34 L38 34 L48 66 L24 66 L40 42 L70 42 L48 66 M62 32 L72 30 L69 31 L76 66"],
  [["car", "taxi", "cab", "drive"], "M8 66 L8 52 Q10 46 20 45 L30 32 Q33 28 40 28 L62 28 Q68 28 72 33 L82 45 Q92 47 92 56 L92 66 L84 66 Q84 54 72 54 Q60 54 60 66 L40 66 Q40 54 28 54 Q16 54 16 66 Z M20 66 Q20 58 28 58 Q36 58 36 66 Q36 74 28 74 Q20 74 20 66 M64 66 Q64 58 72 58 Q80 58 80 66 Q80 74 72 74 Q64 74 64 66 M32 45 L39 34 L64 34 L72 45 Z"],
  [["bus"], "M8 72 L8 26 Q8 18 16 18 L86 18 Q92 18 92 26 L92 72 Z M14 28 L86 28 L86 46 L14 46 L14 28 L32 28 L32 46 L50 46 L50 28 L68 28 L68 46 M18 72 Q18 64 26 64 Q34 64 34 72 Q34 80 26 80 Q18 80 18 72 M66 72 Q66 64 74 64 Q82 64 82 72 Q82 80 74 80 Q66 80 66 72"],
  [["train", "metro", "subway", "tram", "station"], "M14 94 L22 82 L22 22 Q22 10 50 10 Q78 10 78 22 L78 82 L86 94 M22 82 L78 82 M30 22 L70 22 L70 46 L30 46 Z M44 66 L56 66"],
  [["plane", "airport", "flight", "aeroplane", "airplane"], "M10 55 L45 50 L60 20 L68 22 L60 50 L90 45 Q97 50 90 55 L60 58 L68 85 L60 87 L45 60 L10 55"],
  [["cat", "kitten"], "M60 90 Q74 88 74 72 Q76 56 64 48 Q70 40 68 28 L66 12 L55 23 Q50 21 45 23 L34 12 L32 28 Q30 40 36 48 Q26 54 24 70 Q22 88 36 90 L60 90 Q86 92 90 76 Q92 64 84 60 M42 34 L43 36 M57 34 L58 36"],
  [["dog", "puppy"], "M12 28 Q16 44 28 46 L62 46 L68 30 Q70 22 80 22 L86 24 Q95 28 93 37 L80 40 L76 50 L76 86 L69 86 L67 62 L37 62 L35 86 L28 86 L28 46 M74 23 Q66 28 70 40"],
  [["bird", "birds", "pigeon", "crow"], "M8 70 L22 60 Q20 40 42 38 Q46 22 62 24 Q70 26 72 32 L84 34 L72 38 Q74 54 58 64 Q42 72 22 66 Z M34 52 Q46 58 58 48 M62 31 L63 32"],
  [["window", "windows"], "M20 15 L80 15 L80 85 L20 85 Z L50 15 L50 85 L50 50 L80 50 L20 50"],
  [["door", "doorway", "gate"], "M28 92 L28 10 L72 10 L72 92 Z M60 52 L64 52"],
  [["bed", "sofa", "couch", "bunk", "hostel"], "M10 40 L10 75 L10 62 L90 62 L90 75 L90 50 Q70 44 50 50 L30 50 Q18 44 14 52"],
  [["chair", "bench", "stool"], "M28 8 Q34 8 34 16 L34 92 M34 56 L76 56 L76 92 M34 64 L76 64"],
  [["lamp", "light", "candle"], "M30 40 L42 12 L58 12 L70 40 Z L50 40 L50 85 L30 90 L70 90"],
  [["book", "books", "school", "library", "notebook", "class", "exam", "learning", "skill", "skills", "course", "study", "studying", "university", "college"], "M50 25 Q30 12 10 20 L10 80 Q30 72 50 85 Q70 72 90 80 L90 20 Q70 12 50 25 L50 85"],
  [["phone", "call", "message", "text"], "M32 10 L68 10 Q75 10 75 17 L75 83 Q75 90 68 90 L32 90 Q25 90 25 83 L25 17 Q25 10 32 10 Z M45 80 L55 80"],
  [["letter", "mail", "envelope", "email", "postcard"], "M10 25 L90 25 L90 75 L10 75 Z L50 52 L90 25"],
  [["key", "keys"], "M20 50 Q20 32 35 32 Q50 32 50 50 Q50 68 35 68 Q20 68 20 50 L50 50 L88 50 L88 62 L78 62 L78 50"],
  [["ticket", "tickets", "concert", "movie", "cinema"], "M10 30 L90 30 L90 45 Q82 50 90 55 L90 70 L10 70 L10 55 Q18 50 10 45 Z L35 30 L35 70"],
  [["music", "song", "songs", "radio", "guitar", "piano", "band", "singing", "dance", "dancing", "podcast", "microphone", "mic", "recording", "interview"], "M35 80 Q20 80 22 70 Q24 60 38 64 L38 18 L75 10 L75 66 Q60 66 62 58 Q64 50 75 54"],
  [["ball", "football", "soccer", "cricket", "match", "game"], "M50 15 Q85 15 85 50 Q85 85 50 85 Q15 85 15 50 Q15 15 50 15 M22 35 Q50 50 78 35 M22 65 Q50 50 78 65"],
  [["gift", "present", "birthday", "party", "wedding"], "M15 40 L85 40 L85 85 L15 85 Z L50 40 L50 85 L50 40 Q30 15 38 32 L50 40 Q70 15 62 32 Z"],
  [["clock", "watch", "time", "hour"], "M50 12 Q88 12 88 50 Q88 88 50 88 Q12 88 12 50 Q12 12 50 12 L50 50 L70 60"],
  [["camera", "photo", "photos", "picture", "pictures"], "M10 30 L30 30 L36 20 L64 20 L70 30 L90 30 L90 80 L10 80 Z L50 38 Q66 38 66 55 Q66 70 50 70 Q34 70 34 55 Q34 38 50 38"],
  [["bag", "suitcase", "luggage", "backpack", "trip", "travel", "holiday", "vacation", "work", "job", "office", "career"], "M12 35 L88 35 L88 85 L12 85 Z L35 35 L35 20 L65 20 L65 35"],
  [["hat", "cap"], "M6 70 Q50 84 94 70 Q84 62 70 64 Q70 32 50 32 Q30 32 30 64 Q16 62 6 70 Z M30 58 Q50 64 70 58"],
  // People: a head and shoulders in one stroke, for whoever the memory is about.
  [["person", "people", "aunt", "auntie", "aunty", "uncle", "mom", "mum", "mother", "mama", "dad", "father", "papa", "parents", "grandma", "grandmother", "granny", "nana", "nani", "dadi", "grandpa", "grandfather", "grandparents", "sister", "brother", "cousin", "family", "friend", "friends", "wife", "husband", "partner", "son", "daughter", "baby", "kid", "kids", "child", "children", "teacher", "neighbour", "neighbor", "boyfriend", "girlfriend"],
    "M16 94 Q16 66 42 60 Q32 52 33 36 Q34 14 50 14 Q66 14 67 36 Q68 52 58 60 Q84 66 84 94"],
  [["leaf", "leaves", "herb", "herbs", "grass", "vine"], "M12 90 L24 78 Q18 26 84 14 Q78 76 24 78 L37 64 L32 52 L37 64 L50 67 L37 64 L50 50 L44 36 L50 50 L64 54 L50 50 L63 36 L58 27 L63 36 L72 38 L63 36 L76 22"],
  [["computer", "mac", "mac mini", "imac", "desktop", "pc", "device", "devices", "monitor", "screen", "tablet", "ipad"], "M12 16 L88 16 L88 64 L12 64 Z M43 64 L38 84 L62 84 L57 64"],
  [["laptop", "macbook"], "M22 24 L78 24 L78 64 L22 64 Z M8 72 L92 72 L85 82 L15 82 Z"],
  [["video", "videos", "tv", "television", "youtube", "film", "show"], "M10 22 L90 22 L90 76 L10 76 Z M42 36 L62 49 L42 62 Z"],
  [["balcony", "terrace", "porch"], "M6 56 L94 56 L94 90 L6 90 L6 56 L22 56 L22 90 L38 90 L38 56 L54 56 L54 90 L70 90 L70 56 L86 56 L86 90 M38 56 L42 40 L58 40 L62 56 M50 40 Q38 28 44 14 Q56 26 50 40 Q60 26 72 26 Q68 40 50 40"],
];

// The whole set, each drawing with the words it stands for (the first names it).
export const doodleList: readonly (readonly [string[], string])[] = doodles;

const byWord = new Map<string, string>();
for (const [words, d] of doodles) for (const word of words) byWord.set(word, d);

// The drawing for a spoken word, trying it as said and without a plural ending.
export function doodleFor(word: string) {
  const plain = word.toLowerCase().trim();
  const last = plain.split(/\s+/).pop() ?? plain;
  for (const candidate of [plain, last, last.replace(/es$/, ""), last.replace(/s$/, "")]) {
    const d = byWord.get(candidate);
    if (d) return d;
  }
  return null;
}
