# Livorno Prosopography - Database Guide

A historical prosopography database for researching persons, associations, institutions, companies, and their relationships.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Settings & Server](#settings--server)
3. [Entity Types and Relationships](#entity-types-and-relationships)
4. [Import & Export Data](#import--export-data)
5. [Basic Search](#basic-search)
6. [Search Scopes](#search-scopes)
7. [Multiple Scope Selection](#multiple-scope-selection)
8. [Regex Mode](#regex-mode)
9. [Exact Match Mode](#exact-match-mode)
10. [Advanced Query Syntax](#advanced-query-syntax)
11. [Timespan Search](#timespan-search)
12. [Timespan Slider](#timespan-slider)
13. [Search History](#search-history)
14. [Statistics Cards](#statistics-cards)
15. [Explore: Graph, Map & Timeline](#explore-graph-map--timeline)
16. [Search Examples](#search-examples)
17. [Tips & Best Practices](#tips--best-practices)
18. [Troubleshooting](#troubleshooting)

---

## Getting Started

The application requires a local data server to run. The server stores each record as a JSON file on disk and exposes a REST API that the web app talks to.

### Requirements

You'll need to have Python installed.

### Launching

**Easiest way when on Mac:** Double-click **Livorno Prosopography.app** in the project folder. It will start the server and open the app in your default browser automatically. If the server is already running it will just open the browser.

**Manual way:**
```
python3 server/server.py
```
Then open `http://localhost:8081` in your browser.

**Custom port or data directory:**
```
python3 server/server.py --port 9000 --data-dir ~/MyPersons
```

### Server Status

The header shows a server status indicator:
- **● Server** in green — connected and responding
- **● Server** in red — cannot reach the configured server URL

If the indicator is red, open Settings and check the server URL or restart the server.

---

## Settings & Server

Open the settings panel with the **⚙ Settings** button in the header.

### Data Server URL

The most important setting. This is the base URL of the running server.

- Default: `http://localhost:8081`
- Can be any reachable host: `http://192.168.1.10:8081`
- Click **Test** to verify the connection before saving
- Click **Save Settings** to apply — the app will reconnect immediately

### Data Files

Each record is stored as a separate file named `{uuid}.json` in the server's data directory (default: `/Users/lvansnippenburg/Sources/Persons/`). The directory can be changed with `--data-dir` when starting the server.

**To start with a clean slate:** stop the server, empty the data directory, restart.

**To back up:** copy the data directory anywhere. The JSON files are self-contained.

---

## Entity Types and Relationships

### Entity Types

The database supports four types of entities:

**1. Person** (default)
- Individual historical figures
- Has gender field (Male/Female)
- Can have family relationships (married to, child of, brother, sister)

**2. Association**
- Organizations, societies, guilds, clubs
- Icon: 🏛
- Name entered in "Lastname" field (Firstname optional)
- No gender field displayed

**3. Institution**
- Government bodies, churches, schools, hospitals
- Icon: 🏢
- Name entered in "Lastname" field (Firstname optional)
- No gender field displayed

**4. Company**
- Commercial enterprises, trading houses, banks
- Icon: 🏭
- Name entered in "Lastname" field (Firstname optional)
- No gender field displayed

### Relationship Types

**Family Relations:**
- **Married to** ↔ Married to (bidirectional — the reciprocal is created automatically)
- **Child of** → stored only on the child's own record, pointing at the parent (one-way, by design). The parent's own record doesn't store anything back. To edit, remove, or add the relationship, do it from the child's own record.
- Brother ↔ Brother
- Sister ↔ Sister

*Married to/Brother/Sister are bidirectional — the reciprocal is automatically created on the related record.*

**Inferred siblings:** in the relationship **graph** view, two people who both have a "Child of" entry pointing at the same parent are connected by a thinner, fainter dashed line, even without an explicit Brother/Sister entry on file — see "Inferred siblings" under Relationship Network below. If you *do* add an explicit Brother/Sister entry between two such people, that takes precedence and the dashed inferred link is suppressed for that pair.

**Organizational Relations (one-way):**
- **Member of**: Person is a member of an Association
- **Employed by**: Person is employed by an Institution or Company

*These are one-way — no reciprocal is created.*

**Social/Business Relations (bidirectional):**
- Associate ↔ Associate
- Business ↔ Business
- Friend ↔ Friend
- Neighbour ↔ Neighbour
- Other ↔ Other

### Relationship Comments

Every relationship has an optional **Comment** field below the person/type selector — use it to note how you know about the relationship (e.g. a source, a caveat, or a date). Comments are stored on that side of the relationship only; they aren't copied to the other person's reciprocal entry, so a comment on "Married to" from one side won't automatically appear on the other person's own record.

Click the **"+ Insert reference…"** dropdown next to the comment field to pick one of the record's current Zotero or Archief references — selecting one appends its citation to the comment, along with its link if it has one (a Zotero deep link or a URL), so the comment becomes something like `Smith 2020, p. 4 (zotero://...)`. If the comment contains a link (inserted this way, or pasted/typed directly), an **↗** button appears next to it to open that link. Relationships with a comment show a 💬 icon on their chip above the form — hover to read it.

### Working with Entities

**Creating an Entity:**
1. Click **"+ New Entity"** button
2. Select Entity Type from the dropdown
3. Fill in fields — the form adjusts per type (gender hidden for non-persons)
4. Click **Save** — the record is written to disk immediately

**Deleting a Record:**
Deletion is soft: the record is marked with a `deletedAt` timestamp and hidden from the main view. It remains on disk. Use **"Show Deleted"** in Settings to reveal deleted records.

**Copying a Link:**
When editing an existing record, click **🔗 Copy Link** in the modal header to copy a URL to your clipboard. Opening that URL loads the app and jumps straight to that record's edit form, the same as clicking it in the table — handy for sharing a specific record or bookmarking it. (Not shown when creating a new, unsaved entity.) Adding `&type=json` to that URL instead returns the record's raw JSON (e.g. for scripting), without opening the app.

**Notes Field Formatting:**
The **Opmerkingen / Notes** field supports Markdown, edited as rich text — type `**bold**`, `_italic_`, `# Heading`, `- list item`, etc. and it's formatted as you type, no preview step needed. The underlying text is still plain Markdown, so it exports and round-trips through Excel/JSON exactly as typed.

**Filtering by Entity Type:**
- Click entity type stat cards (Persons, Associations, Institutions, Companies)
- Or use Advanced mode: `entityType:association`

---

## Import & Export Data

### Import Excel Files

Click **⬆ Import Excel** in the Settings panel. Importing always adds to or updates existing records — it never wipes the database.

The application supports two Excel formats:

**1. Original Format (Positional Columns):**
- Legacy format with 19 columns in a specific order
- No headers required
- Name variations in brackets: `Smith (Smit, Smythe)`
- Creates new records with generated UUIDs

**2. Exported Format (Named Columns):**
- Excel files previously exported from this application
- Has column headers (UUID, Lastname, Firstname, etc.)
- If a UUID matches an existing record → **updates that record**
- If UUID is missing or not found → **creates a new record**

**Import Tips:**

- Do not delete or modify the UUID column when re-importing exported files — it is used for matching
- Simple multi-value fields (name variations) use semicolons: `value1; value2; value3`
- The **Residences**, **Relationships**, **Zotero**, and **Archief** columns are JSON (e.g. `[{"city":"Livorno","firstseen":"1650",...}]`) — this is what makes a full round trip lossless (every residence with its notes/reference, every relationship with its linked person and comment, every reference with its year/remarks). They aren't meant for hand-editing cell-by-cell; use the app's own editor for that. Files exported before this format existed (or a `type:personName; type:personName`-style cell typed by hand) still import correctly — the importer falls back to the old reading when a cell isn't valid JSON, it just won't carry the extra detail those older formats never had.
- Each imported record is saved to disk immediately

### Export Data

Click **⬇ Export** in the Settings panel. The export includes all currently displayed records — apply filters first to export a subset, or clear search to export everything.

**Excel (.xlsx):**
- One record per row, one field per column
- Simple multi-value fields (name variations) separated by semicolons; **Residences**/**Relationships**/**Zotero**/**Archief** are JSON (see Import Tips above) so a full export → re-import round trip doesn't lose anything
- `City`/`First Seen`/`Last Seen` are a read-only preview of the primary residence — editing them in Excel has no effect on re-import; edit residences in the app, or edit the `Residences` JSON directly if you're comfortable with it
- Filename: `livorno_prosopography_YYYY-MM-DDTHH-MM-SS.xlsx`

**JSON (.json):**
- Complete array of record objects with full structure preserved
- Filename: `livorno_prosopography_YYYY-MM-DDTHH-MM-SS.json`

**Round-trip editing:**
1. Export records to Excel
2. Edit in a spreadsheet (fix typos, add dates, etc.)
3. Re-import — UUID matching updates the correct records

### Export to Gephi

Click **🕸 Export to Gephi** in the Settings panel to download a `.gexf` network file (open it directly in [Gephi](https://gephi.org)) — a separate button from the regular Export, since it's a network file rather than tabular data. Same "currently displayed records" scope as the regular export.

- **Nodes** are the exported entities, carrying every field the record has (entity type, gender, city, profession, origin, religion, birth/death years and places, first/last seen, notes, name variations, Zotero/Archief references, timestamps) as typed Gephi attributes, plus a relationship count. Node color matches the in-app relationship graph (orange for associations/institutions/companies, pink/blue for female/male persons).
- **Edges** come from each record's relationships. Symmetric types (Married to, Brother, Sister, Associate, Business, Friend, Neighbour, Other) become a single **undirected** edge per pair rather than two overlapping ones; one-way types (Child of, Member of, Employed by) become **directed** edges. A relationship pointing at someone outside the current filtered set is skipped, since it can't be drawn without that person's node.
- Filename: `livorno_prosopography_YYYY-MM-DDTHH-MM-SS.gexf`

---

## Basic Search

### Default Behaviour

By default, searches use **fuzzy matching on name fields only**:
- Lastname (including variations)
- Firstname (including variations)
- Patronymic

### Fuzzy Matching Types

| Match Type | Description | Example |
|------------|-------------|---------|
| **Exact** | Identical match | `Berg` matches "Berg" |
| **Prefix** | Starts with query | `Ber` matches "Berg", "Bernini" |
| **Contains** | Query found anywhere | `erg` matches "Berg", "Bergman" |
| **Soundex** | Sounds similar | `Smit` matches "Smith", "Schmitt" |
| **Levenshtein** | Within 2 edits (queries ≥3 chars) | `Bergh` matches "Berg" |

All searches are case-insensitive.

### Enabling Other Modes

| Mode | How to Enable | What It Does |
|------|---------------|--------------|
| **Scope selection** | Click the scope dropdown | Search specific fields |
| **Regex mode** | Click `.*` button | Use regular expressions |
| **Exact match mode** | Click `=` button | Require the whole field to match, not just contain the query |
| **Advanced mode** | Click `AND/OR` button | Use field:value with boolean operators |

---

## Search Scopes

Scopes limit your search to specific fields.

| Scope | Searches |
|-------|----------|
| **All Fields** | Every field (default) |
| **Name** | Lastname, firstname, patronymic + all variations |
| **Lastname** | Lastname + lastname variations |
| **Firstname** | Firstname + firstname variations |
| **Entity Type** | person, association, institution, company |
| **Patronymic** | Patronymic only |
| **Gender** | M or F |
| **Origin** | Geographic origin |
| **City** | Every city in the person's residence history |
| **Profession** | Occupation |
| **Religion** | Religious affiliation |
| **Timespan** | Overall first–last seen across every residence (supports year queries) |
| **Notes** | Notes field |
| **References** | Zotero and Archief references |
| **Relationships** | Related persons' names and relationship types |

### How to Use

1. Click the **"Scope: All ▼"** button
2. Check the field(s) to search
3. Click **Apply**

When multiple scopes are selected, a record matches if it satisfies **any** scope (OR logic). Checking "All Fields" unchecks all others.

---

## Multiple Scope Selection

**Example:**
```
Scopes: Lastname, Origin
Query: "Berg"

Matches:
✓ Person with lastname "van der Berg"
✓ Person with origin "Bergen, Norway"
```

---

## Regex Mode

Click **".*"** to toggle regex mode (blue = active). Uses JavaScript regex syntax with the `i` (case-insensitive) flag.

| Pattern | Matches |
|---------|---------|
| `^van` | Starts with "van" |
| `Berg$` | Ends with "Berg" |
| `^van.*Berg$` | Starts with "van", ends with "Berg" |
| `\d{4}` | Any four-digit number |
| `(Jan\|Johan)` | "Jan" or "Johan" |
| `\bvan\b` | Word boundary "van" |

Invalid regex patterns are silently ignored.

---

## Exact Match Mode

Click **"="** to toggle exact match (blue = active). Normally, searching a specific field (via Search Scopes) matches if the query appears **anywhere** in the field — `Ger` matches "German", "Nigeria", "Algeria". With exact mode on, the field must **equal** the query (still case-insensitive): `Ger` matches nothing, but `German` matches "German" exactly.

This is different from the **Exact** row in the Basic Search table above, which is just the first (and best) of five tiers the *default* fuzzy name search tries automatically — it doesn't stop a shorter or looser query from also matching via prefix/contains/soundex. Exact match mode instead turns **off** partial matching everywhere it applies: specific scopes, "All Fields", and `field:value` conditions in Advanced mode. It has no effect in Regex mode, where `^German$` already does the same thing.

Useful when a short origin/profession/religion value is itself a substring of another value in your data (e.g. filtering strictly for `Ger` → "German" without also pulling in anything merely containing those letters).

---

## Advanced Query Syntax

Click **"AND/OR"** to toggle advanced mode (blue = active).

### Syntax

```
field:value AND field:value
field:value OR field:value
field:!value        (negation)
```

### Field Names

`lastname` · `firstname` · `patronymic` · `origin` · `city` · `profession` · `religion` · `timespan` · `notes` · `references` · `relationships` · `name` · `entityType` · `gender`

### Boolean Operators

**AND** — both conditions must be true:
```
city:Amsterdam AND profession:merchant
```

**OR** — either condition must be true:
```
city:Amsterdam OR city:Rotterdam
```

**! (negation)** — excludes matching records:
```
city:!Livorno
profession:!merchant AND profession:!banker
entityType:!person
```

### Operator Precedence

Operators evaluate left-to-right: `A AND B OR C` → `(A AND B) OR C`

Note: parentheses are not yet supported.

### Without Field Prefix

Queries without `field:` search all fields:
```
Berg AND Amsterdam
```

---

## Timespan Search

The **Timespan** scope searches `firstseen` and `lastseen` to find persons active during a period. A person's residence history can hold several cities, each with its own first/last-seen years — Timespan combines all of them into one overall span (earliest `firstseen` across every residence to latest `lastseen`) rather than tying the search to any single residence.

**Single year:**
```
1650
```
Finds persons where `firstseen ≤ 1650 ≤ lastseen`

**Year range:**
```
1630-1680
```
Finds persons whose entire active period falls within the range.

**With advanced mode:**
```
timespan:1630-1680 AND profession:merchant
```

### Handling Missing Dates

| Missing Field | Single Year | Range |
|---------------|-------------|-------|
| `firstseen` missing | Match if lastseen ≥ query year | Match if lastseen within range |
| `lastseen` missing | Match if firstseen ≤ query year | Match if firstseen within range |
| Both missing | No match | No match |

Year values are extracted from text automatically: `"circa 1650"` → 1650.

---

## Timespan Slider

Beneath the search bar, a slider lets you filter by period without typing a query. By default both handles sit at the lowest and highest `firstseen`/`lastseen` years found across all records (and all of each person's residences), so nothing is filtered until you move them. Drag either handle to narrow the range — the table (and the Visualize view, which reads the same filtered set) updates as you drag. Click **Reset** to return to the full range.

Use the **⏱ Timespan** button in the toolbar to collapse or expand this panel (the choice is remembered). A dot appears on that button when the filter is still narrowing results while the panel is collapsed.

This filters on **overlap**, not containment: a record matches if it was active at *any point* during the selected years, not only if its entire attested period fits inside them. That's the opposite of the Timespan search scope's range syntax above (`1630-1680` there requires the *whole* period to fit inside the range) — deliberately, so a long-lived person doesn't disappear from a narrow slider window just because their full career extends beyond it. Records with no usable `firstseen`/`lastseen` year are excluded once you narrow the range (there's nothing to place them by), same as they're skipped in the Timeline view.

**Moving through time:** click **🎚 Fixed window** to pick a window size (in years, e.g. 10) and scrub it across the dataset with the slider, the **◀ ▶** step buttons, or **▶ Play** to auto-advance — each step re-filters as it moves. While this is active, the dual-handle slider becomes a read-only indicator of where the window currently sits; turn "Fixed window" back off to resize the range freely again.

---

## Search History

Every search is automatically saved with its query, scopes, and timestamp.

- Click the **⏱** button in the search box to view history
- Maximum 20 entries — oldest auto-removed
- Duplicate queries move to the top
- Click an entry to restore the query and scopes
- Persists across browser sessions

---

## Statistics Cards

Click any card to filter the table by that value.

- **Total Entities** — all non-deleted records
- **Male / Female** — filters by gender
- **Relationships** — switches to the Graph view (network sub-view)
- **Object types** (toggle) — Persons, Associations, Institutions, Companies
- **Origin** (toggle) — one card per unique origin value
- **Religion** (toggle) — one card per unique religion value

---

## Explore: Graph, Map & Timeline

The app has two views on your data: the **records table** and the **graph view**. Click **🗺 Visualize** in the header to switch between them (or the **Relationships** stat card to jump straight to the network). Click **📋 Table** to return. Every view shows only entities from the **current filtered set** — use search first to narrow it, and the filter applies to both views.

The graph view has a sidebar to switch between four sub-views:

**📋 List:** Cards showing each entity and its relationships as coloured badges. Click a card to open that record.

**🕸 Graph:** Interactive D3.js force-directed relationship graph.
- Drag nodes to reposition
- Scroll to zoom; drag background to pan. The graph zooms to fit once the layout settles.
- **Node size** reflects how many relationships an entity has — hubs stand out.
- **Labels on demand:** names appear when you zoom in, for the hovered node and its neighbours, and for search matches (small graphs are always fully labelled).
- **Ego network:** click a node to open its record; **double-click** it (in 3D: **shift-double-click**) to show only its neighbourhood (1–3 hops, chosen in the bar at the top). **Show all** or **Esc** returns to the full graph.
- **Timespan slider:** connected people who fall *outside* the selected window stay in the graph but are drawn faded with a dashed outline.
- Click **📷 Save PNG** to export the graph
- The layout toggle cycles **Force** (free-floating) → **Tree** (generations stacked by parent/child depth) → **3D**. In Tree mode, people within the same generation are ordered left-to-right by year of birth where that's known; people without a usable year drift toward the center.
- **3D:** the network floats freely in space (works like the graph in humd-editor). Drag to turn it, right-drag to pan, scroll to zoom.
  - **Click** a node to fly the camera to it; **double-click** or **⌘-click** opens the record; **shift-double-click** shows its ego network (the centre person gets a grey halo).
  - Buttons at the top right: **Time axis**, **Rotate** (turns the graph slowly), **−** / **+** (zoom) and **Fit** (bring everything into view).
  - **Time axis:** height = year (birth year, else first attested year), so generations stack upward through time and contemporaries share a level. Dashed planes mark the years, and a narrowed timespan slider shows as a translucent slab. Heights use *birth* year while the slider filters on *attested* years, so people inside the slab's filter can sit below it. People without any usable year float freely.
  - Searching for a single match flies the camera to it.
  - The chosen layout and the Time axis / Rotate settings are remembered next time.
- **Line styles** show the kind of relationship (no arrowheads; the legend behind the filter button shows each style):
  - solid blue — by marriage (Married)
  - dashed blue — same generation (Brother, Sister)
  - dotted blue — across generations (Child)
  - dotted, in the legend colour — every other relationship (Member, Employed, Associate, Business, Friend, Neighbour, Other)
- Siblings sharing a common parent on file are connected automatically (a thinner, fainter dashed blue line) even without an explicit Brother/Sister entry — see "Inferred siblings" above.

**🗺 Map:** Entities aggregated onto places, drawn on an offline world map. Choose which field to map (city, origin, born in, died in); dot size reflects how many entities share a place. Choosing **City** maps every city in an entity's residence history — someone who lived in both Livorno and Pisa gets a dot at each. Click a dot to list its people. Place names that aren't in the gazetteer (`data/places.json`) — including ethnonyms like "Flemish" — are listed under **Unplaced**; add coordinates there to map them.

**📅 Timeline:** Each entity as a bar across the years, either its **lifespan** (birth–death) or **attestation** (first–last seen, combined across every residence). Hover for details; click to open the record. Entities with no usable dates are counted but not drawn.

### Legend Filtering

Click any relationship type in the legend to toggle it. Works in both views simultaneously.

**Legend groups:**
- Family Relations: married, child, brother, sister
- Organizational Relations: member, employed
- Other Relations: associate, business, friend, neighbour, other

### Livorno Indicator

Entities with no "Livorno" among their residence history's cities appear at 60% opacity in both views.

---

## Search Examples

**All Dutch merchants (advanced):**
```
origin:Dutch AND profession:merchant
```

**Dutch merchants not in Amsterdam:**
```
origin:Dutch AND profession:merchant AND city:!Amsterdam
```

**Names starting with "van", ending with Berg/Burg (regex, lastname scope):**
```
^van.*(Berg|Burg)$
```

**Only people whose origin is exactly "German", not "Germanic" or anyone with "German" merely inside a longer value (exact mode, origin scope):**
```
German
```

**Persons active in 1650:**
```
Scope: Timespan → 1650
```

**Merchants active between 1630 and 1680:**
```
timespan:1630-1680 AND profession:merchant
```

**Notes with 200+ characters (well-documented records):**
```
Scope: Notes, Regex ON → .{200,}
```

**Find all female persons in Amsterdam:**
```
gender:F AND city:Amsterdam
```

**Associations and institutions only:**
```
entityType:!person AND entityType:!company
```

**Find everyone related to a specific person:**
```
Scope: Relationships → Van der Berg
```

**References from the 1650s (regex, references scope):**
```
165\d
```

---

## Tips & Best Practices

**Search precision:**
- Use specific scopes rather than "All Fields"
- `profession:merchant` is more precise than searching "merchant" everywhere
- Add negations to exclude noise: `city:Livorno AND profession:!merchant`

**Iterative workflow:**
1. Start broad — search a name or profession
2. Review results
3. Narrow with scope or advanced syntax
4. Use search history to switch between queries

**Relationship navigation:**
- Click coloured relationship chips inside a record to jump directly to the related entity
- Switch to the graph view after filtering to see only the connections that matter

**Data quality checks:**
- Duplicate detection: search name variations of the same person
- Relationship consistency: search by relationship type to verify reciprocals

---

## Troubleshooting

### Server not connecting

- Check that `server.py` is running (`python3 server/server.py`)
- Open Settings and verify the Server URL
- Click **Test** to check reachability
- Server logs go to `/tmp/prosopography-server.log` when launched via the app

### "No results found"

1. Check for typos
2. Switch to "All Fields" scope
3. Disable regex mode temporarily
4. Try simpler search terms

### Regex not working

1. Confirm the `.*` button is highlighted (active)
2. Test your pattern at regex101.com
3. Remember: regex is case-insensitive by default

### Advanced query not working

1. Confirm the `AND/OR` button is highlighted
2. Use exact format: `field:value AND field:value`
3. Use lowercase field names
4. Parentheses are not yet supported

### Import creates duplicates

The UUID column in exported Excel files is what prevents duplicates on re-import. If you see duplicates, check that the UUID column was not deleted or modified before re-importing.

---

## Technical Details

### Architecture

The application is a client-side single-page app (vanilla JS) served by a local Python HTTP server. The server also handles all data via a simple REST API:

| Method | Endpoint | Action |
|--------|----------|--------|
| GET | `/api/records` | All records |
| GET | `/api/records/{uuid}` | Single record |
| PUT | `/api/records/{uuid}` | Create or update |
| DELETE | `/api/records/{uuid}` | Soft-delete (sets deletedAt) |

Each record is stored as `{uuid}.json` in the data directory. Files are written atomically (temp file → rename) so they are never corrupt.

### Search Architecture

- `refreshRecords(query)` — fetches all records from the server, then filters in-browser
- `searchInRecord(record, query, scopes)` — per-field matching
- `evaluateAdvancedQuery(record, query)` — boolean logic parser
- Debounced input: 280 ms delay

### Browser Storage

Only search history is stored in the browser (localStorage key `searchHistory`, max 20 entries). All record data lives on the server.

### Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

Requires JavaScript ES6+, CSS Grid/Flexbox.

---

## Credits

Developed for historical prosopographical research of the Livorno migrant communities.

**Technologies:** Vanilla JavaScript (ES6+) · Python 3 (http.server) · D3.js v7 · SheetJS (xlsx)
