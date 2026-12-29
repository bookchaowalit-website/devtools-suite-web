import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Workshop toolbox identity (see DESIGN.md): Archivo, with its width axis for stencil-like headings, and Space Mono for labels.
export const archivo = {
  variable: "ff-wb",
  preload: ["/fonts/archivo-latin.4c98b9d4.woff2"],
};

export const spaceMono = {
  variable: "ff-wb-mono",
  preload: [
    "/fonts/space-mono-700-latin.af7cf6d2.woff2",
    "/fonts/space-mono-400-latin.e0c8e616.woff2",
  ],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
