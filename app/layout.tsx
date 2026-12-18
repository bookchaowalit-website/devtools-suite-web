import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Archivo, Space_Mono } from "next/font/google";
import "./globals.css";
import "./workbench.css";
import "./identity.css";
import { SuiteHomeLink } from "@/components/suite-home-link";
import { SITE_URL, SOCIAL_CARD, SUITE_NAME } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

// Workshop toolbox identity (see DESIGN.md): Archivo, with its width axis for stencil-like headings, and Space Mono for labels.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-wb", display: "swap", axes: ["wdth"] });
const spaceMono = Space_Mono({ subsets: ["latin"], variable: "--font-wb-mono", display: "swap", weight: ["400", "700"] });

const SUITE_DESCRIPTION = `${TOOLS.length} developer tools in one place. They run in your browser; only the network checks contact the address you enter.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SUITE_NAME} - browser developer tools`, template: `%s | ${SUITE_NAME}` },
  description: SUITE_DESCRIPTION,
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SUITE_NAME,
    title: `${SUITE_NAME} - browser developer tools`,
    description: SUITE_DESCRIPTION,
    url: "/",
    ...SOCIAL_CARD.openGraph,
  },
  // Card type and image only: a twitter title/description here would override every tool page's own text.
  twitter: { ...SOCIAL_CARD.twitter },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "light dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${spaceMono.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="suite-header">
          <Link href="/" className="suite-brand">{SUITE_NAME}</Link>
          <nav aria-label="Suite">
            <SuiteHomeLink />
            <a href="https://bookchaowalit.com/" className="suite-hub">Bookchaowalit</a>
          </nav>
        </header>
        {children}
        <footer className="suite-footer">
          <nav aria-label="Site">
            <a href="https://bookchaowalit.com/">More projects</a>
            <a href="https://github.com/bookchaowalit-website/devtools-suite-web">Source</a>
            <a href="https://bookchaowalit.com/privacy">Privacy</a>
            <a href="https://monitor.bookchaowalit.com/">Status</a>
            <a href="mailto:bookchaowalit.work@gmail.com">Contact</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
