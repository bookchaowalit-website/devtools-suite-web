import Link from "next/link";
import { JsonConverterWorkspace } from "@/components/json-converter-workspace";
import { ToolCatalog } from "@/components/tool-catalog";
import { TOOLS, toolPath } from "@/lib/tools";

const ENTRIES = TOOLS.map(({ slug, name, description, keywords, group }) => ({ slug, name, description, keywords, group, path: toolPath({ slug }) }));
// The most-used tool works on the first screen; its full page is one link away.
const QUICK_TOOL = toolPath({ slug: "jsonconverter" });

export default function Catalog() {
  return (
    <main id="main" tabIndex={-1} className="catalog">
      <h1>Developer tools that run in your browser</h1>
      <p className="catalog-lede">
        {TOOLS.length} developer tools in one place, grouped by job. They run in your browser; only the network checks contact the address you enter.
      </p>
      <section className="catalog-quick" aria-labelledby="quick-json">
        <div className="catalog-quick-head">
          <h2 id="quick-json">JSON Converter</h2>
          <Link href={QUICK_TOOL} className="catalog-quick-link">Open full page</Link>
        </div>
        <p className="catalog-quick-sub">Paste JSON to format or minify it, or convert it to and from YAML. Runs in your browser.</p>
        <JsonConverterWorkspace />
      </section>
      <ToolCatalog tools={ENTRIES} />
    </main>
  );
}
