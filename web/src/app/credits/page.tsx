import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Credits" };

// Every public-domain image and reference behind the table's art style, and how MoMA works are
// matched and credited (storyboard V2, frame 10: "All credits & public-domain references").
const references = [
  { what: "Tablecloth texture: Fabric 019", who: "ambientCG", licence: "CC0 1.0", href: "https://ambientcg.com/view?id=Fabric019" },
  { what: "Plate (1935/1942), watercolour, graphite and gouache, Index of American Design, 1943.8.7221", who: "National Gallery of Art, Washington", licence: "Public domain (NGA Open Access)", href: "https://www.nga.gov/artworks/19419-plate" },
  { what: "Plate, redware with slip decoration (1815–25), 13.206.3", who: "The Metropolitan Museum of Art", licence: "Public domain (Met Open Access, CC0)", href: "https://www.metmuseum.org/art/collection/search/5962" },
  { what: "Plate, redware (1816), 17.99", who: "The Metropolitan Museum of Art", licence: "Public domain (Met Open Access, CC0)", href: "https://www.metmuseum.org/art/collection/search/5978" },
  { what: "Plate with scalloped rim (late 17th–early 18th century), 29.100.310", who: "The Metropolitan Museum of Art", licence: "Public domain (Met Open Access, CC0)", href: "https://www.metmuseum.org/art/collection/search/48815" },
  { what: "Index of American Design plate and bowl renderings (style reference for the gouache, pencil and marker look)", who: "National Gallery of Art, Washington", licence: "Public domain (NGA Open Access)", href: "https://www.nga.gov/collection/art-object-page.18288.html" },
  { what: "Caveat typeface", who: "Impallari Type", licence: "SIL Open Font License", href: "https://fonts.google.com/specimen/Caveat" },
];

export default function CreditsPage() {
  return <div className="credits-page">
    <h1>Credits</h1>
    <p>Our Table is by Parth and Alfonssette for the MoMA × Anthropic Creative Sprint. Each dish is drawn by Claude from the two meal memories, using an authored library of painted food forms.</p>
    <h2>The table</h2>
    <p>The place settings, plates, notes, glow, name line and picture frames are Alfonssette&apos;s coloured-pencil drawings for this project. The dish in the middle of the shared plate is Claude&apos;s, painted from the food library.</p>
    <h2>MoMA collection</h2>
    <p>Each finished plate shows one work from The Museum of Modern Art&apos;s collection that connects to its foods, found through MoMA&apos;s collection data. The plate credits the work by title, artist and year, and the work&apos;s page on moma.org has its full credit line.</p>
    <h2>Public-domain images and references</h2>
    <ul>
      {references.map((item) => <li key={item.href}>
        <a href={item.href} target="_blank" rel="noreferrer">{item.what}</a>
        <span>{item.who} · {item.licence}</span>
      </li>)}
    </ul>
    <p className="credits-note">The visual direction follows Alfonssette&apos;s moodboard. The Pinterest images in it were references only; none of them is reproduced here.</p>
    <p><Link href="/">Back to Our Table</Link></p>
  </div>;
}
