import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="catalog">
      <h1>Page not found</h1>
      <p><Link className="wb-back" href="/">Back to the tools</Link></p>
    </main>
  );
}
