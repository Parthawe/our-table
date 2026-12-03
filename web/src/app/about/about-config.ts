// The /about page's two things to fill in later. Each is a one-line change.

// The demo film. Empty shows a drawn "film is coming" card in its place.
// Either a direct link to a video file (an .mp4 address from a video host or storage bucket, not a
// YouTube or Vimeo page), or a file in web/public, written from the site's root:
//   export const ABOUT_VIDEO_SRC = "/about/demo.mp4";   // for web/public/about/demo.mp4
// The repository is public and Render serves web/public, so keep a file there small (25 MB or less).
export const ABOUT_VIDEO_SRC = "";

// The still shown before the film plays: Alfonssette's painted dish on the shared plate.
export const ABOUT_VIDEO_POSTER = "/table/ot_shared_dish-on-plate.webp";

// A line about each person, in their own words. While a line is empty, a marked placeholder shows in
// development (npm run dev) and nothing shows on the live site.
export const ABOUT_PEOPLE: Record<"alfonssette" | "parth", string> = {
  alfonssette: "",
  parth: "",
};
