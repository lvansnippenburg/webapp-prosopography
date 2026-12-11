// Headless parse -> (no edit) -> serialize check for the vendored bundle.
import "global-jsdom/register";

// Milkdown/ProseMirror call bare `addEventListener`/`dispatchEvent`; in a browser
// those resolve on the global, jsdom only puts them on `window`.
for (const k of ["addEventListener", "removeEventListener", "dispatchEvent"]) {
  if (typeof globalThis[k] !== "function") globalThis[k] = window[k].bind(window);
}
// Node 24 ships its own global Event/*Event; force jsdom's so instanceof checks
// inside jsdom's dispatchEvent pass.
for (const k of ["Event", "CustomEvent", "KeyboardEvent", "MouseEvent", "InputEvent", "UIEvent", "FocusEvent", "ClipboardEvent", "DragEvent"]) {
  if (window[k]) {
    try { Object.defineProperty(globalThis, k, { value: window[k], configurable: true, writable: true }); } catch {}
  }
}
if (!globalThis.matchMedia && !window.matchMedia) {
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
}

const { createEditor } = await import("../../src/vendor/milkdown.bundle.js");

const samples = [
  "Plain paragraph of text.",
  "**bold** and _em_ and `code` and ~~strike~~.",
  "# Heading one\n\nA paragraph.",
  "- one\n- two\n- three",
  "1. first\n2. second",
  "> a quoted line",
  "A [link](https://example.org) in text.",
  "| A | B |\n| - | - |\n| 1 | 2 |",
];

let pass = 0,
  fail = 0;
for (const src of samples) {
  document.body.innerHTML = "<div id=root></div>";
  const root = document.getElementById("root");
  const h = await createEditor({ root, value: src, onChange: () => {} });
  const out = h.getMarkdown().trim();
  await h.destroy();
  const ok = normalise(out) === normalise(src);
  console.log(ok ? "  ok   " : " FAIL  ", JSON.stringify(src));
  if (!ok) console.log("         got:", JSON.stringify(out));
  ok ? pass++ : fail++;
}

// setMarkdown() + onChange wiring, independent of the parse/serialize check above.
{
  document.body.innerHTML = "<div id=root></div>";
  const root = document.getElementById("root");
  let lastChange = null;
  const h = await createEditor({ root, value: "", onChange: (md) => (lastChange = md) });
  h.setMarkdown("Replaced content.", { silent: true });
  const ok = h.getMarkdown().trim() === "Replaced content." && lastChange === null;
  console.log(ok ? "  ok   " : " FAIL  ", "setMarkdown(silent) replaces content without firing onChange");
  await h.destroy();
  ok ? pass++ : fail++;
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

function normalise(s) {
  return s.replace(/\s+/g, " ").trim();
}
