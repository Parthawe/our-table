import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Credits" };

// Who made what, what Claude does at the table, how MoMA works are matched and credited, and every
// public-domain image and reference (storyboard frame 10: "All credits & public-domain references").
// The corner table (/table-mode?layout=corner) is the earlier layout, kept as a fallback.
const cornerReferences = [
  { what: "Tablecloth texture: Fabric 019", who: "ambientCG", licence: "CC0 1.0", href: "https://ambientcg.com/view?id=Fabric019" },
  { what: "Plate (1935/1942), watercolour, graphite and gouache, Index of American Design, 1943.8.7221", who: "National Gallery of Art, Washington", licence: "Public domain (NGA Open Access)", href: "https://www.nga.gov/artworks/19419-plate" },
  { what: "Plate, redware with slip decoration (1815–25), 13.206.3", who: "The Metropolitan Museum of Art", licence: "Public domain (Met Open Access, CC0)", href: "https://www.metmuseum.org/art/collection/search/5962" },
  { what: "Plate, redware (1816), 17.99", who: "The Metropolitan Museum of Art", licence: "Public domain (Met Open Access, CC0)", href: "https://www.metmuseum.org/art/collection/search/5978" },
  { what: "Plate with scalloped rim (late 17th–early 18th century), 29.100.310", who: "The Metropolitan Museum of Art", licence: "Public domain (Met Open Access, CC0)", href: "https://www.metmuseum.org/art/collection/search/48815" },
  { what: "Index of American Design plate and bowl renderings (style reference for the gouache, pencil and marker look)", who: "National Gallery of Art, Washington", licence: "Public domain (NGA Open Access)", href: "https://www.nga.gov/collection/art-object-page.18288.html" },
];
const typeface = { what: "Libre Caslon Text typeface", who: "Impallari Type", licence: "SIL Open Font License", href: "https://fonts.google.com/specimen/Libre+Caslon+Text" };
const sans = { what: "Inter typeface (small labels)", who: "Rasmus Andersson", licence: "SIL Open Font License", href: "https://fonts.google.com/specimen/Inter" };
const devanagari = { what: "Tiro Devanagari Marathi typeface (Marathi)", who: "Tiro Typeworks", licence: "SIL Open Font License", href: "https://fonts.google.com/specimen/Tiro+Devanagari+Marathi" };

const reference = (item: typeof typeface) => <li key={item.href}>
  <a href={item.href} target="_blank" rel="noreferrer">{item.what}</a>
  <span>{item.who} · {item.licence}</span>
</li>;

export default function CreditsPage() {
  return <div className="credits-page">
    <h1>Credits</h1>
    <p>Said Over Dinner is built by Alfonssette and Parth for the MoMA × Anthropic Creative Sprint.</p>
    <h2>The table</h2>
    <p>The place settings, plates, notes, glow, name line, cups and picture frames were generated with AI from public-domain references, in a gouache, coloured-pencil and marker look. <Link href="/about">See them all</Link>.</p>
    <h2>What Claude does</h2>
    <p>Claude (Haiku 5.5) listens to what the two people tell each other and answers in drawings and a few lines:</p>
    <ul className="credits-list">
      <li>While each person talks about a meal and their good news, it picks up to four things from their story (never food) and draws each as a single line beside the other person&apos;s place. When its drawing doesn&apos;t pass the table&apos;s checks, the table draws the same word from a set of line drawings made for this project.</li>
      <li>It writes the line that joins the two meal stories, a line on each plate, the speech bubbles and the ingredients line.</li>
      <li>While one person talks, it translates each finished phrase into the other person&apos;s language (English, Marathi or Spanish) for a small caption card by their plate. Nothing it translates is kept.</li>
      <li>It paints the dish on the shared plate from both meals, using an authored library of painted food forms, and helps choose the MoMA work.</li>
    </ul>
    <p>Speech is turned into text by the browser&apos;s own speech recognition (in Chrome, that audio goes to Google). Nothing is kept unless both people choose to keep their plate.</p>
    <h2>MoMA collection</h2>
    <p>Each finished plate shows one work from The Museum of Modern Art&apos;s collection, found through MoMA&apos;s collection data. Claude chooses a work whose subject or artist&apos;s life connects to something the two people said, and names the detail in the work, the fact about the artist and the words it is answering. The plate credits the work by title, artist and year, and the work&apos;s page on moma.org has its full credit line.</p>
    <h2>Type</h2>
    <ul>{reference(typeface)}{reference(sans)}{reference(devanagari)}</ul>
    <h2>Public-domain images and references</h2>
    <p>The live table&apos;s plate rims are cut from these museum plates. The earlier corner layout, kept as a fallback, also uses the tablecloth.</p>
    <ul>{cornerReferences.map(reference)}</ul>
    <p className="credits-note">The visual direction follows Alfonssette&apos;s moodboard. The Pinterest images in it were references only; none of them is reproduced here.</p>
    <p><Link href="/">Back to Said Over Dinner</Link></p>
  </div>;
}
