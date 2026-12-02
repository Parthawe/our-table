// One-line doodles for the things people most often mention, in a 100 by 100 box. Claude chooses the
// words; when its own drawing doesn't pass the checks (several strokes, too long, outside the box),
// the table draws the word from this set instead. Each entry lists the words it stands for.

const doodles: [string[], string][] = [
  [["house", "home", "building", "rooftop", "roof", "flat", "apartment", "city", "town", "village", "place", "space", "room", "neighbourhood", "neighborhood"], "M15 85 L15 45 L50 15 L85 45 L85 85 L60 85 L60 62 L40 62 L40 85 Z"],
  [["sun", "sunny", "morning", "summer", "sunshine"], "M50 8 L50 30 Q70 30 70 50 L92 50 L70 50 Q70 70 50 70 L50 92 L50 70 Q30 70 30 50 L8 50 L30 50 Q30 30 50 30"],
  [["moon", "night", "midnight"], "M60 15 Q25 25 30 60 Q40 88 75 82 Q45 75 42 48 Q42 25 60 15"],
  [["star", "stars"], "M50 10 L61 38 L92 38 L67 57 L77 88 L50 69 L23 88 L33 57 L8 38 L39 38 Z"],
  [["cloud", "sky", "weather"], "M20 70 Q8 70 10 56 Q12 44 26 46 Q28 26 48 28 Q64 18 74 36 Q92 36 90 54 Q90 70 74 70 Z"],
  [["rain", "rainy", "storm", "monsoon"], "M20 55 Q8 55 12 42 Q16 32 28 34 Q34 18 52 22 Q68 14 76 30 Q92 32 88 48 Q86 55 74 55 Z L24 70 L18 88"],
  [["umbrella"], "M10 50 Q50 0 90 50 Q77 42 70 50 Q60 42 50 50 L50 82 Q50 92 40 88"],
  [["tree", "park", "garden", "forest", "woods", "yard"], "M50 92 L50 58 Q24 62 30 42 Q30 18 50 22 Q72 18 70 42 Q76 62 50 58"],
  [["flower", "flowers", "rose", "plant", "plants"], "M50 92 L50 55 Q35 50 38 38 Q30 25 45 25 Q50 12 58 25 Q72 25 64 38 Q68 50 50 55"],
  [["mountain", "mountains", "hill", "hills"], "M5 85 L35 30 L48 52 L62 25 L95 85 Z"],
  [["river", "sea", "ocean", "beach", "wave", "waves", "lake", "water", "pool", "coast", "shore", "island", "bay", "harbour", "harbor", "swim", "swimming"], "M5 55 Q20 40 35 55 Q50 70 65 55 Q80 40 95 55"],
  [["boat", "ship", "ferry"], "M10 60 L90 60 L75 80 L25 80 Z L50 60 L50 15 L80 50 L50 50"],
  [["bike", "bicycle", "cycle", "cycling"], "M25 68 L45 68 L60 42 L40 42 L25 68 L10 68 Q10 53 25 53 Q40 53 40 68 Q40 83 25 83 Q10 83 10 68 M75 53 Q90 53 90 68 Q90 83 75 83 Q60 83 60 68 Q60 53 75 53 L75 68 L60 42 L56 32 L66 32"],
  [["car", "taxi", "cab", "drive"], "M8 70 L8 55 L22 52 L32 36 L68 36 L80 52 L92 55 L92 70 L80 70 Q75 82 68 70 L32 70 Q25 82 18 70 Z"],
  [["bus"], "M12 75 L12 20 L88 20 L88 75 L12 75 L12 45 L88 45 L88 75 L72 75 L72 85 L62 85 L62 75 L38 75 L38 85 L28 85 L28 75"],
  [["train", "metro", "subway", "tram", "station"], "M20 80 L20 25 Q20 12 50 12 Q80 12 80 25 L80 80 Z L20 52 L80 52 L80 80 L70 94 L30 94 L20 80"],
  [["plane", "airport", "flight", "aeroplane", "airplane"], "M10 55 L45 50 L60 20 L68 22 L60 50 L90 45 Q97 50 90 55 L60 58 L68 85 L60 87 L45 60 L10 55"],
  [["cat", "kitten"], "M30 85 Q24 55 35 45 L30 24 L45 37 Q55 34 62 37 L72 24 L68 45 Q80 55 72 85 Q55 92 30 85"],
  [["dog", "puppy"], "M20 85 L22 50 Q18 30 30 25 L28 10 L40 22 Q50 20 55 30 L80 32 Q86 40 78 46 L60 48 L62 85 L52 85 L50 60 L32 60 L30 85 Z"],
  [["bird", "birds", "pigeon", "crow"], "M10 50 Q30 30 50 50 Q70 30 90 50"],
  [["window", "windows"], "M20 15 L80 15 L80 85 L20 85 Z L50 15 L50 85 L50 50 L80 50 L20 50"],
  [["door", "doorway", "gate"], "M28 92 L28 10 L72 10 L72 92 Z M60 52 L64 52"],
  [["bed", "sofa", "couch", "bunk", "hostel"], "M10 40 L10 75 L10 62 L90 62 L90 75 L90 50 Q70 44 50 50 L30 50 Q18 44 14 52"],
  [["chair", "bench", "stool"], "M30 10 L30 90 M30 55 L72 55 L72 90 M30 12 L70 12 L70 55"],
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
  [["hat", "cap"], "M10 75 L90 75 Q80 68 70 70 L68 35 Q50 28 32 35 L30 70 Q20 68 10 75"],
  [["balcony", "terrace", "porch"], "M10 40 L90 40 L90 85 L10 85 L10 40 L25 40 L25 85 L40 85 L40 40 L55 40 L55 85 L70 85 L70 40"],
];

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
