# Requirements and acceptance criteria: devtools-suite-web

What this app must do, and how to see that it does. Taken on 2026-12-31 from `PRODUCT.md` and from the behaviour that the
code and tests already hold; it adds no new promise. A named test checks the main part of its criterion, not every word of it. What the app is, for whom and what it must not claim: `PRODUCT.md`.

## Acceptance criteria

### AC-01 Find a tool

- **Given / when:** A visitor opens `/` and searches.
- **Then:** The catalogue lists 17 tools. Search narrows the list, says when nothing matches and can be cleared. Every listed tool opens its page.
- **Checked by:**
  - `e2e/saved-data.e2e.ts`: "the home page: search narrows the list, a quick JSON converter works, every tool opens"
  - `tests/catalog-search.test.tsx`: "shows an empty state with a Clear search button when nothing matches"

### AC-02 Encode and hash

- **Given / when:** A user enters text in Base64, URL Encoder or Hash Generator.
- **Then:** The result follows the input: Base64 keeps Thai and emoji, URL encoding matches the browser's own functions, and SHA digests of text or a file are correct.
- **Checked by:**
  - `e2e/tools.e2e.ts`: "Base64: Thai and emoji survive a round trip, URL-safe drops the padding, a bad value is explained"
  - `e2e/tools.e2e.ts`: "URL Encoder: encode, decode, plus as space, whole URL, query table, a broken escape"
  - `e2e/tools.e2e.ts`: "Hash Generator: known SHA digests of text and of a file, formats, and a checksum check"

### AC-03 Convert and calculate

- **Given / when:** A user uses the JSON, number base, date or beam tools.
- **Then:** Known inputs give the expected values, including large integers and month ends. The beam result is an illustration, not an engineering design check.
- **Checked by:**
  - `e2e/tools.e2e.ts`: "JSON Converter: format, minify, JSON to YAML and back, a syntax error points at its line"
  - `e2e/tools.e2e.ts`: "Number Base Converter: all four fields follow each other, big and negative numbers, prefix copy"
  - `e2e/tools.e2e.ts`: "Date Calculator: days between, month-end rule, negative amounts and a bad amount"
  - `e2e/tools.e2e.ts`: "Engineering Calculator: beam results match the textbook formulas, bad input is explained"

### AC-04 Text tools are safe to use

- **Given / when:** A user pastes text into Markdown Editor or Diff Checker.
- **Then:** The Markdown preview shows HTML as text and makes no link for script or data addresses. The copied diff of LF text is one that `git apply` accepts. Pasted CRLF text becomes LF, so the patch may need `--ignore-whitespace` for a CRLF file.
- **Checked by:**
  - `e2e/tools.e2e.ts`: "Markdown Editor: the preview follows the text, HTML is not run, reset can be undone"
  - `tests/markdown-editor.test.ts`: "escapes raw HTML and attribute quotes"
  - `tests/markdown-editor.test.ts`: "rejects script schemes including case, encoding and whitespace variants"
  - `tests/diffchecker.test.ts`: "git apply accepts the copied diff and it reproduces the changed text"

### AC-05 Wrong input

- **Given / when:** A value cannot be read: a bad cron field, regex pattern, JavaScript, JSON or colour channel.
- **Then:** The tool shows an error message. Cron Helper lists no runs for a bad field, and Color Picker keeps the last valid colour. Code Minifier does not report broken CSS or HTML.
- **Checked by:**
  - `e2e/tools.e2e.ts`: "Cron Helper: reads an expression in words, lists five runs, rejects a bad field"
  - `e2e/tools.e2e.ts`: "Regex Tester: matches, groups, flags, replace and an invalid pattern"
  - `e2e/tools.e2e.ts`: "Code Minifier: JSON, CSS and JavaScript shrink, broken code is reported"
  - `e2e/tools.e2e.ts`: "Color Picker: HEX and RGB edits agree, a wrong channel is flagged and keeps the last color"

### AC-06 Saved clipboard items

- **Given / when:** A user saves, pins, deletes and reloads in Clipboard Manager.
- **Then:** Items stay after a reload, a delete can be undone, and Save waits until the saved items are read so it cannot write over them.
- **Checked by:**
  - `e2e/saved-data.e2e.ts`: "Clipboard Manager: save, find, pin, copy and reload keep the items"
  - `e2e/saved-data.e2e.ts`: "Clipboard Manager: delete can be undone, and a delete stays after reload"
  - `e2e/tools.e2e.ts`: "Clipboard Manager: Save waits for the saved items, so it cannot write over them"

### AC-07 Storage or clipboard fails

- **Given / when:** Saved data is damaged, the list cannot be written, or clipboard access is blocked.
- **Then:** Damaged data is ignored and the tool keeps working. A failed save or delete is said to the user. A blocked clipboard is explained.
- **Checked by:**
  - `e2e/saved-data.e2e.ts`: "Clipboard Manager: damaged saved data is ignored and the tool keeps working"
  - `e2e/saved-data.e2e.ts`: "Clipboard Manager: when the browser cannot store, the visitor is told the item will be lost"
  - `e2e/saved-data.e2e.ts`: "deleting the last item when the list cannot be saved says so: it comes back"
  - `e2e/saved-data.e2e.ts`: "Clipboard Manager: Paste reads the clipboard, and a blocked clipboard is explained"

### AC-08 Latency test

- **Given / when:** A user tests an address that answers or cannot be reached, or enters an ftp or javascript address or nothing.
- **Then:** Runs are listed with timings, a failed run says Failed and the page keeps working, and an ftp or javascript address or an empty box is refused. Text shaped like `name:123` is read as a host and port.
- **Checked by:**
  - `e2e/tools.e2e.ts`: "Latency Test: times this site and a stubbed address, keeps history, rejects a bad URL"
  - `e2e/tools.e2e.ts`: "Latency Test: an unreachable address is a readable failure, and the page keeps working"

### AC-09 Privacy

- **Given / when:** A visitor uses the tools.
- **Then:** Tool input is handled in the browser; the Latency Test contacts the address the user enters. The home page says the network checks do so. The Markdown editor does not write to browser storage.
- **Checked by:**
  - `tests/pages.test.tsx`: "links every tool with its route and an accurate privacy notice"
  - `tests/workbench-pages.test.tsx`: "/markdown-editor stores nothing: no storage calls and no keep-draft switch"
- **Not caught by a test:** a tool that starts sending or storing input. Check the network tab and the storage in the review.

### AC-10 Unknown and old addresses

- **Given / when:** A visitor opens an address that does not exist, or a former tool subdomain.
- **Then:** An unknown address gets the 404 page. A former subdomain redirects permanently to its tool.
- **Checked by:**
  - `e2e/saved-data.e2e.ts`: "security headers, a real 404 page, and the old subdomains forward to their tool"
  - `tests/suite.test.ts`: "maps every tool's former subdomain to its suite path"

### AC-11 Error reports

- **Given / when:** Something fails in the browser or on the server.
- **Then:** With no Sentry address nothing is sent. User, request data, breadcrumbs and extra context are removed from each error, and query strings of addresses in its text are cut. Free text is not searched for personal data. The SDK's own session and delivery reports do not pass this filter.
- **Checked by:**
  - `tests/sentry.test.ts`: "Sentry stays disabled when no DSN is configured"
  - `tests/sentry.test.ts`: "scrubEvent drops request data, user, breadcrumbs and extra context"
  - `tests/sentry.test.ts`: "strips queries from the top-level message, logentry and fingerprint of a thrown string"
  - `tests/sentry.test.ts`: "strips query strings from URLs in the exception message, frames and debug images"

### AC-12 Keyboard

- **Given / when:** A user works with the keyboard.
- **Then:** The catalogue and the tool pages have a focusable main area for the skip link, and Enter in the Latency Test address box runs the test.
- **Checked by:**
  - `tests/catalog-search.test.tsx`: "uses a focusable main landmark for the skip link"
  - `tests/workbench-shell.test.tsx`: "uses the main landmark as the skip-link target"
  - `e2e/tools.e2e.ts`: "Latency Test: times this site and a stubbed address, keeps history, rejects a bad URL"
- **Not caught by a test:** the Tab order and keyboard use of each tool.

## Done when

1. `npm run lint`, `npm run typecheck` and `npm test` pass, and so does CI on the pull request.
2. Every criterion above still holds. A change of behaviour changes its criterion and its test in the same pull request.
3. After the merge the live address in `PRODUCT.md` answers 200 and shows the change.
