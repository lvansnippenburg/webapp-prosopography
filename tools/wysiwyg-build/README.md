# wysiwyg-build

Build tooling for the **Notes field's** rich-text (WYSIWYG) editor, built on
[Milkdown](https://milkdown.dev/) (ProseMirror + remark).

The app itself has no bundler, so this folder produces a single vendored ESM
file that the app loads directly:

```
npm install        # once
npm run build      # -> ../../src/vendor/milkdown.bundle.js  (committed)
npm test           # headless parse -> serialize round-trip check
```

`../../src/vendor/milkdown.bundle.js` **is committed**. The app never runs
Node; it just loads the committed bundle. Re-run `npm run build` and commit
the result whenever anything in this folder changes.

## Files

| File | Purpose |
| --- | --- |
| `src/entry.js` | Public surface: `createEditor()` |
| `src/editor.js` | Milkdown factory + the get/set-markdown helpers `modal.js` calls |
| `build.mjs` | esbuild config |
| `test-roundtrip.mjs` | jsdom round-trip assertions |

Deliberately minimal compared to a full note-taking editor: just CommonMark +
GFM (headers, bold/italic, lists, links, tables, blockquotes, code) via
`commonmark`/`gfm`/`history`/`clipboard`/`listener`. No custom syntax layer —
no wikilinks, footnotes, or citations — since a person record's `notes` field
has nothing for those to point at.
