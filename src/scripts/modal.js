"use strict";

// ── Modal / Form ───────────────────────────────────────────────────

function makeVariationItem(value = "") {
  const div = document.createElement("div");
  div.className = "array-item";
  div.innerHTML = `
        <input type="text" class="variation-input" value="${escapeHtml(value)}" placeholder="Variation">
        <button class="btn-danger btn-small remove-item">✕</button>
    `;
  div.querySelector(".remove-item").addEventListener("click", () => div.remove());
  return div;
}

// Detect and resolve URLs in reference text.
// Supports: https://, zotero://, and local PDF paths.
function resolveRefLink(value) {
  if (!value) return null;
  if (value.startsWith("https://")) return { url: value };
  if (value.startsWith("zotero://")) return { url: value, isZotero: true };
  if (/^[^/]+\/[^/]+\/[^/]+\/[^/]+\.pdf$/i.test(value)) {
    const filePath = `${value}`;
    return { url: `${location.protocol}//${location.hostname}:8080/?file=${encodeURIComponent(filePath)}` };
  }
  return null;
}

// Extract the first zotero:// URL from a text field (remarks might contain surrounding text).
function extractZoteroUrl(text) {
  if (!text) return null;
  const match = text.match(/zotero:\/\/[^\s]+/);
  return match ? match[0] : null;
}

// Extract the first zotero:// or https:// URL from free text — used for
// fields (like a relationship comment) that may embed a link inline among
// other text, e.g. "documented in the parish register (zotero://...)".
function extractEmbeddedUrl(text) {
  if (!text) return null;
  const match = text.match(/(zotero:\/\/|https:\/\/)[^\s)]+/);
  return match ? match[0] : null;
}

// Resolve a {reference, remarks} reference object (a Zotero or Archief entry)
// to an openable link, if it has one — same two-step check (reference field
// itself, then a zotero:// URL embedded in remarks) used by the .ref-reference
// open button and reused when a relationship comment links to a reference.
function resolveReferenceLink(ref) {
  let link = resolveRefLink((ref.reference || "").trim());
  if (!link) {
    const zoteroUrl = extractZoteroUrl((ref.remarks || "").trim());
    if (zoteroUrl) link = resolveRefLink(zoteroUrl);
  }
  return link;
}

// Scrolls a .ref-reference input to show the end of its value. Only called
// when the field isn't being actively edited (right after it's populated, and
// on blur) so normal typing/click/Home/End caret behavior is never disturbed.
function scrollRefReferenceToEnd(input) {
  input.scrollLeft = input.scrollWidth;
}

function makeRefItem(ref = {}) {
  const div = document.createElement("div");
  div.className = "array-item";
  div.innerHTML = `
        <div class="array-item-fields">
            <input type="text" class="ref-reference" value="${escapeHtml(ref.reference)}" placeholder="Reference">
            <input type="text" class="ref-year"      value="${escapeHtml(ref.year)}" placeholder="Year (optional)">
            <input type="text" class="ref-remarks"   value="${escapeHtml(ref.remarks)}" placeholder="Remarks (optional)">
        </div>
        <button class="btn-small ref-open-link" title="Open reference" style="display:none;align-self:flex-start;padding:4px 7px;line-height:1;">&#8599;</button>
        <button class="btn-danger btn-small remove-item" style="align-self:flex-start;">✕</button>
    `;
  const refInput = div.querySelector(".ref-reference");
  const yearInput = div.querySelector(".ref-year");
  const remarksInput = div.querySelector(".ref-remarks");
  const openBtn = div.querySelector(".ref-open-link");

  function updateOpenBtn() {
    const link = resolveReferenceLink({
      reference: refInput.value.trim(),
      remarks: remarksInput.value.trim(),
    });
    openBtn.style.display = link ? "" : "none";
    if (link) {
      openBtn.title = link.isZotero ? "Open in Zotero" : "Open reference";
      openBtn.onclick = () => window.open(link.url, "_blank");
    }
  }

  // A "special paste" from Zotero is three parts joined by "; ":
  //   "Author Year, Page" ; year ; zotero://open-pdf/...?annotation=...
  // Detect that shape (exactly two semicolons → three parts) and fan the
  // parts out across the reference, year, and remarks fields.
  refInput.addEventListener("paste", (e) => {
    const text = (e.clipboardData || window.clipboardData)?.getData("text") || "";
    const parts = text.split(";");
    if (parts.length !== 3) return; // not a Zotero paste — let the browser handle it
    e.preventDefault();
    refInput.value = parts[0].trim();
    yearInput.value = parts[1].trim();
    remarksInput.value = parts[2].trim();
    updateOpenBtn();
  });

  refInput.addEventListener("input", updateOpenBtn);
  remarksInput.addEventListener("input", updateOpenBtn);
  updateOpenBtn();

  // Show the tail of a long value whenever the field isn't being edited:
  // once for the initial pre-filled value, and again each time it's blurred.
  // Deferred to the next frame because this div isn't attached to the
  // document yet — the caller appends it right after makeRefItem() returns —
  // and scrollWidth isn't meaningful until layout has run on a live element.
  requestAnimationFrame(() => scrollRefReferenceToEnd(refInput));
  refInput.addEventListener("blur", () => scrollRefReferenceToEnd(refInput));

  div.querySelector(".remove-item").addEventListener("click", () => {
    const val = refInput.value.trim();
    if (!val || confirm(`Remove this reference?\n\n"${val}"`)) div.remove();
  });
  return div;
}

// One entry in a person's residence history: a city plus the period they
// were attested there, optional notes, and an optional reference. The
// "+ Insert reference" picker/open-button logic mirrors makeRelationshipItem's
// comment-reference picker (same shared Zotero/Archief ref list, same
// resolveRefLink/extractEmbeddedUrl link detection).
function makeResidenceItem(res = {}) {
  const div = document.createElement("div");
  div.className = "array-item";
  div.innerHTML = `
        <div class="array-item-fields">
            <input type="text" class="res-city" value="${escapeHtml(res.city)}" placeholder="City" list="city-suggestions">
            <input type="text" class="res-firstseen" value="${escapeHtml(res.firstseen)}" placeholder="First seen">
            <input type="text" class="res-lastseen" value="${escapeHtml(res.lastseen)}" placeholder="Last seen">
            <input type="text" class="res-notes" value="${escapeHtml(res.notes)}" placeholder="Notes (optional)">
            <div class="rel-comment-row" style="display:flex;gap:6px;align-items:center;">
                <input type="text" class="res-reference" value="${escapeHtml(res.reference)}" placeholder="Reference (optional)" style="flex:1;">
                <select class="res-ref-picker" title="Insert a reference from this record" style="max-width:150px;flex-shrink:0;"></select>
                <button class="btn-small res-ref-open-link" title="Open reference" style="display:none;flex-shrink:0;padding:4px 7px;line-height:1;">&#8599;</button>
            </div>
        </div>
        <button class="btn-danger btn-small remove-item" style="align-self:flex-start;">✕</button>
    `;

  const referenceInput = div.querySelector(".res-reference");
  const refPicker = div.querySelector(".res-ref-picker");
  const openBtn = div.querySelector(".res-ref-open-link");

  // Same live-read-from-form pattern as makeRelationshipItem's refPicker:
  // the record's current Zotero/Archief refs, re-read each time the dropdown
  // opens so a reference added earlier in this same edit session is included.
  let refOptions = [];
  function refreshRefPickerOptions() {
    refOptions = [
      ...collectRefs("zotero-container").map((r) => ({ ...r, source: "Zotero" })),
      ...collectRefs("archief-container").map((r) => ({ ...r, source: "Archief" })),
    ];
    refPicker.innerHTML =
      '<option value="">+ Insert reference…</option>' +
      refOptions
        .map((r, i) => `<option value="${i}">${escapeHtml(r.source)}: ${escapeHtml(r.reference)}</option>`)
        .join("");
  }
  refPicker.addEventListener("mousedown", refreshRefPickerOptions);
  refreshRefPickerOptions();

  function updateOpenBtn() {
    const text = referenceInput.value.trim();
    let link = resolveRefLink(text); // the whole field is just a URL
    if (!link) {
      const embedded = extractEmbeddedUrl(text); // a URL embedded among other text
      if (embedded) link = resolveRefLink(embedded);
    }
    openBtn.style.display = link ? "" : "none";
    if (link) {
      openBtn.title = link.isZotero ? "Open in Zotero" : "Open reference";
      openBtn.onclick = () => window.open(link.url, "_blank");
    }
  }

  refPicker.addEventListener("change", () => {
    const idx = refPicker.value;
    if (idx === "") return;
    const ref = refOptions[idx];
    const link = resolveReferenceLink(ref);
    const insertText = link ? `${ref.reference} (${link.url})` : ref.reference;
    referenceInput.value = referenceInput.value.trim()
      ? `${referenceInput.value.trim()} ${insertText}`
      : insertText;
    refPicker.value = "";
    updateOpenBtn();
  });

  referenceInput.addEventListener("input", updateOpenBtn);
  updateOpenBtn();

  div.querySelector(".remove-item").addEventListener("click", () => div.remove());
  return div;
}

function collectResidences(containerId) {
  return [...document.getElementById(containerId).querySelectorAll(".array-item")]
    .map((item) => ({
      city: item.querySelector(".res-city")?.value.trim() || "",
      firstseen: item.querySelector(".res-firstseen")?.value.trim() || "",
      lastseen: item.querySelector(".res-lastseen")?.value.trim() || "",
      notes: item.querySelector(".res-notes")?.value.trim() || "",
      reference: item.querySelector(".res-reference")?.value.trim() || "",
    }))
    .filter((r) => r.city);
}

function collectVariations(containerId) {
  return [...document.getElementById(containerId).querySelectorAll(".variation-input")]
    .map((i) => i.value.trim())
    .filter(Boolean);
}

function collectRefs(containerId) {
  return [...document.getElementById(containerId).querySelectorAll(".array-item")]
    .map((item) => ({
      reference: item.querySelector(".ref-reference")?.value.trim() || "",
      year: item.querySelector(".ref-year")?.value.trim() || "",
      remarks: item.querySelector(".ref-remarks")?.value.trim() || "",
    }))
    .filter((r) => r.reference);
}

function showPersonPicker() {
  return new Promise((resolve) => {
    const modal = document.getElementById("person-picker-modal");
    const searchInput = document.getElementById("person-picker-search");
    const resultsDiv = document.getElementById("person-picker-results");
    const closeBtn = document.getElementById("person-picker-close");

    // Clear previous state
    searchInput.value = "";
    resultsDiv.innerHTML = "";

    // Render all persons initially
    const renderResults = async (query = "") => {
      const records = await apiGetAll().catch(() => []);
      const filtered = records
        .filter((r) => !r.deletedAt)
        .filter((r) => {
          if (!query) return true;
          const q = query.toLowerCase();
          return (
            r.lastname.toLowerCase().includes(q) ||
            r.firstname.toLowerCase().includes(q) ||
            (r.patronymic && r.patronymic.toLowerCase().includes(q))
          );
        })
        .sort((a, b) => a.lastname.localeCompare(b.lastname));

      resultsDiv.innerHTML = "";
      if (filtered.length === 0) {
        resultsDiv.innerHTML =
          '<p style="text-align:center;color:var(--mid-grey);padding:20px;">No persons found</p>';
        return;
      }

      filtered.forEach((r) => {
        const item = document.createElement("div");
        item.className = "person-picker-item";

        // Entity type indicator
        let entityIcon = "";
        if (r.entityType === "association") entityIcon = "🏛 ";
        else if (r.entityType === "institution") entityIcon = "🏢 ";
        else if (r.entityType === "company") entityIcon = "🏭 ";

        const entityTypeLabel =
          r.entityType && r.entityType !== "person" ? ` [${r.entityType}]` : "";

        item.innerHTML = `
          <div style="font-weight:600;">${entityIcon}${escapeHtml(r.firstname)} ${escapeHtml(r.lastname)}${escapeHtml(entityTypeLabel)}</div>
          <div style="font-size:11px;color:var(--mid-grey);">${escapeHtml(r.patronymic)} ${r.yob ? `(${escapeHtml(r.yob)})` : ""} ${escapeHtml(r.origin)}</div>
        `;
        item.addEventListener("click", () => {
          modal.classList.add("hidden");
          resolve({ uuid: r.uuid, name: `${r.firstname} ${r.lastname}` });
        });
        resultsDiv.appendChild(item);
      });
    };

    // Search on input
    let debounce;
    searchInput.addEventListener("input", (e) => {
      clearTimeout(debounce);
      debounce = setTimeout(() => renderResults(e.target.value), 200);
    });

    // Close handlers
    const cancel = () => {
      modal.classList.add("hidden");
      resolve(null);
    };
    closeBtn.onclick = cancel;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) cancel();
    });

    // Show modal and render initial results
    modal.classList.remove("hidden");
    renderResults();
    searchInput.focus();
  });
}

function makeRelationshipItem(rel = {}) {
  const div = document.createElement("div");
  div.className = "array-item";
  div.innerHTML = `
        <div class="array-item-fields">
            <input type="text" class="rel-person-name" value="${escapeHtml(rel.personName)}" placeholder="Click to select person" readonly style="cursor:pointer;background:var(--ice-blue);">
            <input type="hidden" class="rel-person-uuid" value="${escapeHtml(rel.personUuid)}">
            <select class="rel-type">
                <option value="married" ${rel.type === "married" ? "selected" : ""}>Married to</option>
                <option value="child" ${rel.type === "child" ? "selected" : ""}>Child of</option>
                <option value="brother" ${rel.type === "brother" ? "selected" : ""}>Brother</option>
                <option value="sister" ${rel.type === "sister" ? "selected" : ""}>Sister</option>
                <option value="member" ${rel.type === "member" ? "selected" : ""}>Member of</option>
                <option value="employed" ${rel.type === "employed" ? "selected" : ""}>Employed by</option>
                <option value="associate" ${rel.type === "associate" ? "selected" : ""}>Associate</option>
                <option value="business" ${rel.type === "business" ? "selected" : ""}>Business</option>
                <option value="friend" ${rel.type === "friend" ? "selected" : ""}>Friend</option>
                <option value="neighbour" ${rel.type === "neighbour" ? "selected" : ""}>Neighbour</option>
                <option value="other" ${rel.type === "other" ? "selected" : ""}>Other</option>
            </select>
            <div class="rel-comment-row" style="display:flex;gap:6px;align-items:center;">
                <input type="text" class="rel-comment" value="${escapeHtml(rel.comment)}" placeholder="Comment (optional)" style="flex:1;">
                <select class="rel-ref-picker" title="Insert a reference from this record" style="max-width:150px;flex-shrink:0;"></select>
                <button class="btn-small rel-comment-open-link" title="Open reference" style="display:none;flex-shrink:0;padding:4px 7px;line-height:1;">&#8599;</button>
            </div>
        </div>
        <button class="btn-danger btn-small remove-item" style="align-self:flex-start;">✕</button>
    `;

  const nameInput = div.querySelector(".rel-person-name");
  const uuidInput = div.querySelector(".rel-person-uuid");
  const commentInput = div.querySelector(".rel-comment");
  const refPicker = div.querySelector(".rel-ref-picker");
  const commentOpenBtn = div.querySelector(".rel-comment-open-link");

  // Click to open person picker
  nameInput.addEventListener("click", async () => {
    const selected = await showPersonPicker();
    if (selected) {
      nameInput.value = selected.name;
      uuidInput.value = selected.uuid;
    }
  });

  // "Insert reference" dropdown: lists the record's current Zotero/Archief
  // references, read live from the form (not the saved record) so a reference
  // added earlier in the same editing session is included. Refreshed right
  // before the dropdown opens rather than once at creation time, so it stays
  // current if the user adds another reference afterward.
  let refOptions = [];
  function refreshRefPickerOptions() {
    refOptions = [
      ...collectRefs("zotero-container").map((r) => ({ ...r, source: "Zotero" })),
      ...collectRefs("archief-container").map((r) => ({ ...r, source: "Archief" })),
    ];
    refPicker.innerHTML =
      '<option value="">+ Insert reference…</option>' +
      refOptions
        .map((r, i) => `<option value="${i}">${escapeHtml(r.source)}: ${escapeHtml(r.reference)}</option>`)
        .join("");
  }
  refPicker.addEventListener("mousedown", refreshRefPickerOptions);
  refreshRefPickerOptions();

  function updateCommentOpenBtn() {
    const text = commentInput.value.trim();
    let link = resolveRefLink(text); // the whole comment is just a URL
    if (!link) {
      const embedded = extractEmbeddedUrl(text); // a URL embedded among other text
      if (embedded) link = resolveRefLink(embedded);
    }
    commentOpenBtn.style.display = link ? "" : "none";
    if (link) {
      commentOpenBtn.title = link.isZotero ? "Open in Zotero" : "Open reference";
      commentOpenBtn.onclick = () => window.open(link.url, "_blank");
    }
  }

  refPicker.addEventListener("change", () => {
    const idx = refPicker.value;
    if (idx === "") return;
    const ref = refOptions[idx];
    const link = resolveReferenceLink(ref);
    const insertText = link ? `${ref.reference} (${link.url})` : ref.reference;
    commentInput.value = commentInput.value.trim()
      ? `${commentInput.value.trim()} ${insertText}`
      : insertText;
    refPicker.value = "";
    updateCommentOpenBtn();
  });

  commentInput.addEventListener("input", updateCommentOpenBtn);
  updateCommentOpenBtn();

  div.querySelector(".remove-item").addEventListener("click", () => div.remove());
  return div;
}

function collectRelationships(containerId) {
  return [...document.getElementById(containerId).querySelectorAll(".array-item")]
    .map((item) => ({
      personUuid: item.querySelector(".rel-person-uuid")?.value.trim() || "",
      personName: item.querySelector(".rel-person-name")?.value.trim() || "",
      type: item.querySelector(".rel-type")?.value || "other",
      comment: item.querySelector(".rel-comment")?.value.trim() || "",
    }))
    .filter((r) => r.personUuid);
}

async function showRelationshipNetwork() {
  const content = document.getElementById("relationship-network-content");
  const legendItems = document.getElementById("legend-items");

  // Initialize active relationship types if empty (default: all active)
  if (activeRelationshipTypes.size === 0) {
    const allRelTypes = [
      ...RELATIONSHIP_GROUPS.family,
      ...RELATIONSHIP_GROUPS.organizational,
      ...RELATIONSHIP_GROUPS.other,
    ];
    // Hide "member" relationships by default.
    allRelTypes.forEach((type) => { if (type !== "member") activeRelationshipTypes.add(type); });
  }

  // Use currently filtered records from the view
  const activeRecords =
    filteredRecords.length > 0
      ? filteredRecords
      : await apiGetAll().then((records) => records.filter((r) => !r.deletedAt)).catch(() => []);

  // Update entity count display
  const entityCountEl = document.getElementById("network-entity-count");
  if (entityCountEl) {
    entityCountEl.textContent = `(${activeRecords.length} ${activeRecords.length === 1 ? "entity" : "entities"})`;
  }

  // Build network map: personUuid -> {person, relationships: [{type, toUuid, toName}]}
  const networkMap = new Map();

  // Get all relationship types (family, organizational, and other)
  const allRelTypes = [
    ...RELATIONSHIP_GROUPS.family,
    ...RELATIONSHIP_GROUPS.organizational,
    ...RELATIONSHIP_GROUPS.other,
  ];

  activeRecords.forEach((person) => {
    const rels = person.relationships || [];
    // Filter by active relationship types
    const relevantRels = rels.filter(
      (rel) => allRelTypes.includes(rel.type) && activeRelationshipTypes.has(rel.type),
    );

    if (relevantRels.length > 0) {
      if (!networkMap.has(person.uuid)) {
        networkMap.set(person.uuid, {
          person: person,
          relationships: [],
        });
      }

      relevantRels.forEach((rel) => {
        networkMap.get(person.uuid).relationships.push({
          type: rel.type,
          toUuid: rel.personUuid,
          toName: rel.personName,
        });
      });
    }
  });

  // Helper function to create legend items with click handlers
  const createLegendItem = (type) => {
    const item = document.createElement("div");
    item.className = "legend-item";
    item.style.cursor = "pointer";
    item.style.userSelect = "none";
    item.dataset.relationType = type;

    const isActive = activeRelationshipTypes.has(type);
    item.style.opacity = isActive ? "1" : "0.6";
    item.title = isActive
      ? `Click to hide ${type} relationships`
      : `Click to show ${type} relationships`;

    item.innerHTML = `
      ${legendLineSample(type)}
      <span>${type.charAt(0).toUpperCase() + type.slice(1)}</span>
    `;

    // Click handler to toggle filter
    item.addEventListener("click", () => {
      if (activeRelationshipTypes.has(type)) {
        activeRelationshipTypes.delete(type);
      } else {
        activeRelationshipTypes.add(type);
      }

      // Re-render the network with new filters
      showRelationshipNetwork();

      // If graph view is active, re-render the graph too
      const graphContainer = document.getElementById("relationship-graph-container");
      if (graphContainer.style.display !== "none") {
        renderRelationshipGraph();
      }
    });

    return item;
  };

  // Render legend with grouped sections
  legendItems.innerHTML = "";

  const filterHint = document.createElement("div");
  filterHint.style.cssText = "font-size:10px; color:var(--mid-grey); margin-bottom:2px";
  filterHint.textContent = "click to filter";
  legendItems.appendChild(filterHint);

  // Family Relations group
  const familyGroup = document.createElement("div");
  familyGroup.style.display = "flex";
  familyGroup.style.flexWrap = "wrap";
  familyGroup.style.gap = "12px";
  familyGroup.style.width = "100%";

  const familyLabel = document.createElement("div");
  familyLabel.style.fontWeight = "600";
  familyLabel.style.fontSize = "11px";
  familyLabel.style.width = "100%";
  familyLabel.style.marginBottom = "-4px";
  familyLabel.textContent = "Family Relations:";
  familyGroup.appendChild(familyLabel);

  RELATIONSHIP_GROUPS.family.forEach((type) => {
    familyGroup.appendChild(createLegendItem(type));
  });

  legendItems.appendChild(familyGroup);

  // Organizational Relations group
  const orgGroup = document.createElement("div");
  orgGroup.style.display = "flex";
  orgGroup.style.flexWrap = "wrap";
  orgGroup.style.gap = "12px";
  orgGroup.style.width = "100%";
  orgGroup.style.marginTop = "12px";

  const orgLabel = document.createElement("div");
  orgLabel.style.fontWeight = "600";
  orgLabel.style.fontSize = "11px";
  orgLabel.style.width = "100%";
  orgLabel.style.marginBottom = "-4px";
  orgLabel.textContent = "Organizational Relations:";
  orgGroup.appendChild(orgLabel);

  RELATIONSHIP_GROUPS.organizational.forEach((type) => {
    orgGroup.appendChild(createLegendItem(type));
  });

  legendItems.appendChild(orgGroup);

  // Other Relations group
  const otherGroup = document.createElement("div");
  otherGroup.style.display = "flex";
  otherGroup.style.flexWrap = "wrap";
  otherGroup.style.gap = "12px";
  otherGroup.style.width = "100%";
  otherGroup.style.marginTop = "12px";

  const otherLabel = document.createElement("div");
  otherLabel.style.fontWeight = "600";
  otherLabel.style.fontSize = "11px";
  otherLabel.style.width = "100%";
  otherLabel.style.marginBottom = "-4px";
  otherLabel.textContent = "Other Relations:";
  otherGroup.appendChild(otherLabel);

  RELATIONSHIP_GROUPS.other.forEach((type) => {
    otherGroup.appendChild(createLegendItem(type));
  });

  legendItems.appendChild(otherGroup);

  // Filter button toggles legend items
  const btnLegendFilter = document.getElementById("btn-legend-filter");
  if (btnLegendFilter && !btnLegendFilter._hasToggleListener) {
    btnLegendFilter._hasToggleListener = true;
    btnLegendFilter.addEventListener("click", () => {
      const sidebar = btnLegendFilter.closest(".network-sidebar");
      const open = legendItems.style.display === "none";
      legendItems.style.display = open ? "flex" : "none";
      btnLegendFilter.classList.toggle("active", open);
      sidebar.classList.toggle("legend-open", open);
    });
  }

  // Network search input for graph view
  const networkSearchInput = document.getElementById("network-search-input");
  if (networkSearchInput && !networkSearchInput._hasSearchListener) {
    networkSearchInput._hasSearchListener = true;
    let searchDebounce;
    networkSearchInput.addEventListener("input", (e) => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        applyNetworkSearchHighlight(e.target.value);
      }, 200);
    });
    // Clear highlight on blur, re-apply on focus if text exists
    networkSearchInput.addEventListener("focus", () => applyNetworkSearchHighlight(networkSearchInput.value));
    networkSearchInput.addEventListener("blur", () => applyNetworkSearchHighlight(""));
  }

  // Layout toggle button
  const viewBtns = document.querySelector(".network-view-btns");
  if (viewBtns && !document.getElementById("btn-layout-toggle")) {
    const btn = document.createElement("button");
    btn.id = "btn-layout-toggle";
    btn.className = "btn-ghost btn-small network-icon-btn";
    btn.title = "Layout (click to cycle Force → Tree → 3D)";
    btn.innerHTML = GRAPH_LAYOUT_ICONS[graphLayoutMode];
    btn.style.display = "none"; // Hidden by default, shown when graph view is active
    btn.onclick = cycleGraphLayoutMode;
    viewBtns.appendChild(btn);
  }

  // Set initial active state for view buttons
  document.getElementById("btn-list-view").classList.add("active");
  document.getElementById("btn-graph-view").classList.remove("active");

  // Render network
  content.innerHTML = "";

  if (networkMap.size === 0) {
    content.innerHTML =
      '<p style="text-align:center;color:var(--mid-grey);padding:40px;">No relationships found</p>';
  } else {
    // Convert to array and sort by person name
    const networkArray = Array.from(networkMap.values());
    networkArray.sort((a, b) => {
      const nameA = `${a.person.firstname} ${a.person.lastname}`.toLowerCase();
      const nameB = `${b.person.firstname} ${b.person.lastname}`.toLowerCase();
      return nameA.localeCompare(nameB);
    });

    networkArray.forEach(({ person, relationships }) => {
      const card = document.createElement("div");
      card.className = "network-person-card";
      card.dataset.uuid = person.uuid;

      // Apply opacity if the person has no residence in Livorno
      const isLivorno = recordResidesInLivorno(person);
      if (!isLivorno) {
        card.style.opacity = "0.6";
      }

      // Group relationships by person to show multiple relationship types
      const relsByPerson = new Map();
      relationships.forEach((rel) => {
        if (!relsByPerson.has(rel.toUuid)) {
          relsByPerson.set(rel.toUuid, {
            name: rel.toName,
            types: [],
          });
        }
        relsByPerson.get(rel.toUuid).types.push(rel.type);
      });

      // Build relationship badges HTML
      let badgesHTML = "";
      relsByPerson.forEach(({ name, types }, uuid) => {
        types.forEach((type) => {
          const color = RELATIONSHIP_COLORS[type];
          badgesHTML += `<div class="network-rel-badge" style="background: ${color}">${escapeHtml(type)}: ${escapeHtml(name)}</div>`;
        });
      });

      card.innerHTML = `
        <div class="network-person-name">${escapeHtml(person.firstname)} ${escapeHtml(person.lastname)}</div>
        <div class="network-person-details">
          ${escapeHtml(person.patronymic)} ${person.yob ? `(${escapeHtml(person.yob)})` : ""} ${escapeHtml(person.origin)} ${escapeHtml(residenceCitiesLabel(person))}
        </div>
        <div class="network-relationships">
          ${badgesHTML}
        </div>
      `;

      // Click to open person
      card.addEventListener("click", async () => {
        await openEditModal(person.uuid);
      });

      content.appendChild(card);
    });
  }
}

// ── Relationship graph ─────────────────────────────────────────────
//
// Three layouts share one data builder (buildRelationshipGraphData):
//   "force" – D3 force layout in SVG
//   "tree"  – SVG; generations on y, birth year on x
//   "3d"    – WebGL (vendored 3d-force-graph, lazy-loaded), modelled on
//             humd-editor's 3D graph: a free 3D force layout with orbit
//             controls, plus an optional "Time axis" that pins each node's
//             height to its year (see renderRelationshipGraph3D).
// Shared extras: node size by degree, labels on demand, ego-network mode
// (double-click a node in 2D, shift-double-click in 3D), and timespan-slider
// dimming of neighbours that fall outside the selected window.

const GRAPH_LAYOUT_MODES = ["force", "tree", "3d"];
const GRAPH_LAYOUT_ICONS = { force: "&#x2146;", tree: "&#x2608;", "3d": "3D" };
const GRAPH_LABEL_ZOOM = 1.5; // SVG zoom level from which every label shows
const GRAPH_ALWAYS_LABEL_MAX_NODES = 25; // small graphs: always label everything
const GRAPH_3D_LABEL_DISTANCE = 220; // 3D: label nodes closer than this to the camera
const GRAPH_3D_MAX_LABELS = 150;
const GRAPH_CLICK_DELAY_MS = 250; // wait this long so a double-click can cancel the single click

let graphRenderToken = 0; // discards results of superseded async renders
let graph3DLibPromise = null;
let graph3DDrawing = null; // {stop, camera, fit, zoomBy, setRotate} of the live 3D view
let graph3DCameraKey = null; // ego/time-axis state the live 3D camera belongs to

function graphNodeIsOrganization(d) {
  const entityType = d.entityType || "person";
  return entityType === "association" || entityType === "institution" || entityType === "company";
}

// Node fill color (mirrored by gephiNodeColor in data.js).
function graphNodeColor(d) {
  if (graphNodeIsOrganization(d)) return "#e8913a"; // Orange for organizations
  if (d.gender === "F") return "#d87093"; // Pink for women
  return "#5a9db5"; // Blue for men (default)
}

// Edge line styles. Edges carry no labels or arrowheads, so the line itself
// encodes the relationship — the legend (showRelationshipNetwork) draws the
// same samples, so it doubles as the key:
//   by marriage (married)               → solid blue
//   same generation (brother/sister)    → dashed blue
//   across generations (child)          → dotted blue
//   every other type                    → dotted, in that type's legend colour
const FAMILY_LINE_COLOR = "#4A6FA5";
const GRAPH_LINE_DASH = "7,4";
const GRAPH_LINE_DOT = "0.1,4.5"; // near-zero dashes + round caps render as dots

function graphLinkStyle(type) {
  switch (type) {
    case "married":
      return { color: FAMILY_LINE_COLOR, dash: null };
    case "sibling":
    case "brother":
    case "sister":
      return { color: FAMILY_LINE_COLOR, dash: GRAPH_LINE_DASH };
    case "child":
      return { color: FAMILY_LINE_COLOR, dash: GRAPH_LINE_DOT };
    default:
      return { color: RELATIONSHIP_COLORS[type] || RELATIONSHIP_COLORS.other, dash: GRAPH_LINE_DOT };
  }
}

function graphNodeHoverColor(d) {
  if (graphNodeIsOrganization(d)) return "#c97a2e";
  if (d.gender === "F") return "#c06080";
  return "#4a8da8";
}

// Non-Livorno people and neighbours outside the timespan slider's window are
// drawn faded rather than dropped, so the network around them stays legible.
function graphNodeBaseOpacity(d) {
  return (d.isLivorno ? 1 : 0.3) * (d.inTimespan ? 1 : 0.35);
}

function graphNodeMatches(d, q) {
  return d.name.toLowerCase().includes(q) || d.details.toLowerCase().includes(q);
}

function graphLinkEndId(end) {
  return typeof end === "string" ? end : end.id;
}

// Builds {nodes, links, egoNode} from the currently filtered records (falling
// back to every non-deleted record), honouring the legend's active
// relationship types and the ego-network selection.
// Small SVG sample of a relationship type's graph line, for the legend.
function legendLineSample(type) {
  const { color, dash } = graphLinkStyle(type);
  return `<svg class="legend-line" width="26" height="10" aria-hidden="true">
    <line x1="3" y1="5" x2="23" y2="5" stroke="${color}" stroke-width="2.5"
      stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""} />
  </svg>`;
}

async function buildRelationshipGraphData() {
  const [activeRecords, allRecords] = await Promise.all([
    Promise.resolve(
      filteredRecords.length > 0
        ? filteredRecords
        : apiGetAll().then((records) => records.filter((r) => !r.deletedAt)).catch(() => []),
    ),
    apiGetAll().catch(() => []),
  ]);

  const recordLookup = new Map();
  allRecords.forEach((r) => recordLookup.set(r.uuid, r));

  const timespanActive = timespanFilterIsActive();
  const makeNode = (id, record, name) => {
    const birthYear = parseYear(record?.yob);
    const span = record ? recordYearSpan(record) : { first: null };
    return {
      id,
      name: name || "",
      details: record
        ? `${record.patronymic || ""} ${record.yob ? `(${record.yob})` : ""}`.trim()
        : "",
      isLivorno: record ? recordResidesInLivorno(record) : false,
      gender: record?.gender,
      entityType: record?.entityType || "person",
      birthYear,
      year: birthYear !== null ? birthYear : span.first,
      inTimespan:
        !timespanActive || (record ? recordOverlapsYearRange(record, timespanFrom, timespanTo) : false),
      degree: 0,
    };
  };

  let nodes = [];
  let links = [];
  const nodeMap = new Map();

  const allRelTypes = [
    ...RELATIONSHIP_GROUPS.family,
    ...RELATIONSHIP_GROUPS.organizational,
    ...RELATIONSHIP_GROUPS.other,
  ];

  activeRecords.forEach((person) => {
    const relevantRels = (person.relationships || []).filter(
      (rel) => allRelTypes.includes(rel.type) && activeRelationshipTypes.has(rel.type),
    );
    if (relevantRels.length === 0) return;

    if (!nodeMap.has(person.uuid)) {
      const node = makeNode(
        person.uuid,
        person,
        `${person.firstname || ""} ${person.lastname || ""}`.trim(),
      );
      nodes.push(node);
      nodeMap.set(person.uuid, node);
    }

    relevantRels.forEach((rel) => {
      if (!nodeMap.has(rel.personUuid)) {
        const targetNode = makeNode(rel.personUuid, recordLookup.get(rel.personUuid), rel.personName);
        nodes.push(targetNode);
        nodeMap.set(rel.personUuid, targetNode);
      }

      // brother/sister collapse into one "sibling" edge type for display
      const graphType = rel.type === "brother" || rel.type === "sister" ? "sibling" : rel.type;
      links.push({
        source: person.uuid,
        target: rel.personUuid,
        type: graphType,
        ...graphLinkStyle(graphType),
      });
    });
  });

  // Inferred sibling edges: two nodes whose "child" links point at the same
  // parent are siblings even without an explicit brother/sister entry. Only
  // drawn when the underlying data (child) and sibling coloring (brother or
  // sister) are both currently toggled on in the legend, and only between
  // nodes already present from other active relationships.
  if (
    activeRelationshipTypes.has("child") &&
    (activeRelationshipTypes.has("brother") || activeRelationshipTypes.has("sister"))
  ) {
    const childrenByParent = new Map();
    links.forEach((l) => {
      if (l.type !== "child") return;
      if (!childrenByParent.has(l.target)) childrenByParent.set(l.target, []);
      childrenByParent.get(l.target).push(l.source);
    });

    const existingSiblingPairs = new Set();
    links.forEach((l) => {
      if (l.type !== "sibling") return;
      existingSiblingPairs.add([l.source, l.target].sort().join("|"));
    });

    const addedPairs = new Set();
    childrenByParent.forEach((childIds) => {
      for (let i = 0; i < childIds.length; i++) {
        for (let j = i + 1; j < childIds.length; j++) {
          const pairKey = [childIds[i], childIds[j]].sort().join("|");
          if (existingSiblingPairs.has(pairKey) || addedPairs.has(pairKey)) continue;
          addedPairs.add(pairKey);
          links.push({
            source: childIds[i],
            target: childIds[j],
            type: "sibling",
            ...graphLinkStyle("sibling"),
            inferred: true, // drawn thinner/fainter than an explicit sibling entry
          });
        }
      }
    });
  }

  // Node size by degree (counted over the full graph, before any ego
  // filtering, so a hub keeps its size inside its own ego network).
  links.forEach((l) => {
    nodeMap.get(l.source).degree++;
    nodeMap.get(l.target).degree++;
  });
  const maxDegree = d3.max(nodes, (n) => n.degree) || 1;
  const radius = d3.scaleSqrt().domain([1, Math.max(2, maxDegree)]).range([12, 32]).clamp(true);
  nodes.forEach((n) => (n.r = radius(Math.max(1, n.degree))));

  // Ego network: keep only nodes within graphEgoHops of the chosen centre.
  let egoNode = null;
  if (graphEgoCenter && !nodeMap.has(graphEgoCenter)) graphEgoCenter = null; // filtered away
  if (graphEgoCenter) {
    const adjacency = new Map(nodes.map((n) => [n.id, []]));
    links.forEach((l) => {
      adjacency.get(l.source).push(l.target);
      adjacency.get(l.target).push(l.source);
    });
    const reached = new Set([graphEgoCenter]);
    let frontier = [graphEgoCenter];
    for (let hop = 1; hop <= graphEgoHops && frontier.length; hop++) {
      const next = [];
      frontier.forEach((id) =>
        adjacency.get(id).forEach((nb) => {
          if (!reached.has(nb)) {
            reached.add(nb);
            next.push(nb);
          }
        }),
      );
      frontier = next;
    }
    nodes = nodes.filter((n) => reached.has(n.id));
    links = links.filter((l) => reached.has(l.source) && reached.has(l.target));
    egoNode = nodeMap.get(graphEgoCenter);
  }

  return { nodes, links, egoNode };
}

function enterEgoNetwork(uuid) {
  graphEgoCenter = uuid;
  graph3DCameraKey = null; // refit the 3D camera to the new neighbourhood
  renderRelationshipGraph();
}

function exitEgoNetwork() {
  if (!graphEgoCenter) return;
  graphEgoCenter = null;
  graph3DCameraKey = null;
  renderRelationshipGraph();
}

function updateEgoBar(egoNode) {
  const bar = document.getElementById("graph-ego-bar");
  if (!bar) return;
  bar.classList.toggle("hidden", !egoNode);
  if (egoNode) {
    document.getElementById("graph-ego-name").textContent = egoNode.name || "(unnamed)";
    document.getElementById("graph-ego-hops").value = String(graphEgoHops);
  }
  const hint = document.getElementById("graph-hint");
  if (hint) {
    hint.textContent =
      graphLayoutMode === "3d"
        ? `${graph3DTimeAxis ? "Height = year (birth, else first attested) · " : ""}Click a node to fly to it · double-click or ⌘-click to open · shift-double-click for its ego network · drag to rotate · right-drag to pan · scroll to zoom`
        : "Scroll to zoom (labels appear when zoomed in) · double-click a node for its ego network";
  }
}

function updateLayoutToggleButton() {
  const layoutBtn = document.getElementById("btn-layout-toggle");
  if (!layoutBtn) return;
  layoutBtn.innerHTML = GRAPH_LAYOUT_ICONS[graphLayoutMode];
  layoutBtn.classList.toggle("active", graphLayoutMode !== "force");
  layoutBtn.title = `Layout: ${graphLayoutMode} (click to cycle Force → Tree → 3D)`;
}

function cycleGraphLayoutMode() {
  const i = GRAPH_LAYOUT_MODES.indexOf(graphLayoutMode);
  graphLayoutMode = GRAPH_LAYOUT_MODES[(i + 1) % GRAPH_LAYOUT_MODES.length];
  saveGraphViewPrefs();
  graph3DCameraKey = null;
  renderRelationshipGraph();
}

// One-time wiring for the ego-network bar and its Escape shortcut.
function setupGraphControls() {
  const bar = document.getElementById("graph-ego-bar");
  if (!bar || bar._wired) return;
  bar._wired = true;
  document.getElementById("graph-ego-clear").addEventListener("click", exitEgoNetwork);
  document.getElementById("graph-ego-hops").addEventListener("change", (e) => {
    graphEgoHops = parseInt(e.target.value, 10) || 2;
    graph3DCameraKey = null;
    renderRelationshipGraph();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !graphEgoCenter) return;
    if (document.querySelector(".modal-overlay:not(.hidden)")) return;
    if (document.getElementById("relationship-graph-container").offsetParent === null) return;
    exitEgoNetwork();
  });
}

function renderRelationshipGraph() {
  setupGraphControls();
  setupGraph3DToolbar();
  updateLayoutToggleButton();
  updateGraph3DToolbar();
  const token = ++graphRenderToken;

  buildRelationshipGraphData()
    .then((data) => {
      if (token !== graphRenderToken) return;
      updateEgoBar(data.egoNode);
      const is3D = graphLayoutMode === "3d";
      document.getElementById("relationship-graph").style.display = is3D ? "none" : "block";
      document.getElementById("relationship-graph-3d-wrap").style.display = is3D ? "block" : "none";
      if (is3D) return renderRelationshipGraph3D(data, token);
      stopGraph3D();
      renderRelationshipGraph2D(data);
    })
    .catch((err) => {
      console.error("Failed to render relationship graph:", err);
      notify(`Failed to render graph: ${err.message}`, "error");
    });
}

// Search box → highlight. Styles the input, then defers to whichever renderer
// (2D or 3D) is active via graphViewHooks.
function applyNetworkSearchHighlight(query) {
  const networkSearchInput = document.getElementById("network-search-input");
  if (networkSearchInput) {
    const active = !!query.trim();
    networkSearchInput.style.borderColor = active ? "var(--ice-blue-dark)" : "var(--light-grey)";
    networkSearchInput.style.boxShadow = active ? "0 0 0 2px var(--ice-blue)" : "none";
  }
  if (graphViewHooks) graphViewHooks.applySearch(query);
}

// ── 2D (SVG) renderer: force + tree ────────────────────────────────

// See https://d3js.org/getting-started
function renderRelationshipGraph2D({ nodes, links, egoNode }) {
  const svg = d3.select("#relationship-graph");
  const container = document.getElementById("relationship-graph-container");
  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;

  svg.attr("width", width).attr("height", height);
  svg.selectAll("*").remove();
  graphViewHooks = null;

  if (nodes.length === 0) {
    svg
      .append("text")
      .attr("x", width / 2)
      .attr("y", height / 2)
      .attr("text-anchor", "middle")
      .attr("fill", "#999")
      .text("No relationships in this category");
    return;
  }

  const g = svg.append("g");

  // Neighbour lookup for hover highlighting (ids, before D3 swaps them for objects)
  const linkedByIndex = {};
  links.forEach((d) => (linkedByIndex[`${d.source},${d.target}`] = 1));
  const isConnected = (a, b) =>
    linkedByIndex[`${a.id},${b.id}`] || linkedByIndex[`${b.id},${a.id}`] || a.id === b.id;

  // Generation depths for the tree layout. "child" is stored one-way on the
  // offspring's own record, pointing at the parent (source = child, target =
  // parent), so the child is always one level deeper than its parent.
  const depths = {};
  nodes.forEach((n) => (depths[n.id] = 0));
  for (let i = 0; i < 5; i++) {
    links.forEach((l) => {
      if (l.type !== "child") return;
      const sId = graphLinkEndId(l.source);
      const tId = graphLinkEndId(l.target);
      depths[sId] = Math.max(depths[sId], depths[tId] + 1);
    });
  }

  const familyTypes = [...RELATIONSHIP_GROUPS.family, "child", "sibling"];
  const simulation = d3
    .forceSimulation(nodes)
    .force(
      "link",
      d3
        .forceLink(links)
        .id((d) => d.id)
        .distance((d) => (familyTypes.includes(d.type) ? 80 : 180)),
    )
    .force("charge", d3.forceManyBody().strength(graphLayoutMode === "tree" ? -500 : -300))
    .force("collision", d3.forceCollide().radius((d) => d.r + 30));

  if (graphLayoutMode === "tree") {
    // Within each generation band (y = depth), order nodes left-to-right by
    // birth year when we have at least two distinct years to spread across;
    // otherwise fall back to the plain center pull. Nodes with no parseable
    // yob just drift toward the horizontal center instead of being dropped.
    const knownYears = nodes.map((n) => n.birthYear).filter((y) => y !== null);
    const minYear = knownYears.length ? d3.min(knownYears) : null;
    const maxYear = knownYears.length ? d3.max(knownYears) : null;
    let xForce;
    if (knownYears.length >= 2 && minYear !== maxYear) {
      const yearScale = d3.scaleLinear().domain([minYear, maxYear]).range([80, width - 80]);
      xForce = d3
        .forceX((d) => (d.birthYear !== null ? yearScale(d.birthYear) : width / 2))
        .strength((d) => (d.birthYear !== null ? 0.4 : 0.05));
    } else {
      xForce = d3.forceX(width / 2).strength(0.1);
    }
    simulation
      .force("y", d3.forceY((d) => depths[d.id] * 150 + 100).strength(1))
      .force("x", xForce)
      .force("center", null);
  } else {
    simulation.force("center", d3.forceCenter(width / 2, height / 2)).force("x", null).force("y", null);
  }

  // Line style per relationship type (graphLinkStyle) — no arrowheads.
  const link = g
    .append("g")
    .selectAll("line")
    .data(links)
    .join("line")
    .attr("stroke", (d) => d.color)
    .attr("stroke-width", (d) => (d.inferred ? 1.5 : d.dash === GRAPH_LINE_DOT ? 2.5 : 2))
    .attr("stroke-opacity", (d) => (d.inferred ? 0.45 : 0.8))
    .attr("stroke-linecap", "round")
    .attr("stroke-dasharray", (d) => d.dash);

  const node = g
    .append("g")
    .selectAll("g")
    .data(nodes)
    .join("g")
    .attr("class", "graph-node")
    .call(d3.drag().on("start", dragstarted).on("drag", dragged).on("end", dragended));

  const isEgo = (d) => egoNode && d.id === egoNode.id;

  node
    .append("circle")
    .attr("r", (d) => d.r)
    .attr("fill", graphNodeColor)
    .attr("stroke", (d) => (isEgo(d) ? "#333" : d.inTimespan ? "#fff" : "#999"))
    .attr("stroke-width", (d) => (isEgo(d) ? 4 : 2))
    .attr("stroke-dasharray", (d) => (d.inTimespan ? null : "3,2"))
    .attr("opacity", graphNodeBaseOpacity)
    .style("cursor", "pointer");

  node
    .append("text")
    .attr("class", "graph-label")
    .text((d) => d.name)
    .attr("x", 0)
    .attr("y", (d) => -(d.r + 5))
    .attr("text-anchor", "middle")
    .attr("font-size", "11px")
    .attr("font-weight", "600")
    .attr("fill", "#333")
    .attr("opacity", graphNodeBaseOpacity)
    .style("pointer-events", "none");

  node
    .append("text")
    .attr("class", "graph-label")
    .text((d) => d.details)
    .attr("x", 0)
    .attr("y", (d) => d.r + 15)
    .attr("text-anchor", "middle")
    .attr("font-size", "9px")
    .attr("fill", "#666")
    .attr("opacity", graphNodeBaseOpacity)
    .style("pointer-events", "none");

  // Labels on demand: everything when zoomed in (or the graph is small),
  // otherwise only the hovered node + neighbours, search matches and the
  // ego-network centre.
  let zoomK = 1;
  let hovered = null;
  let searchQuery = "";
  let searchMatches = null;
  const alwaysLabel = nodes.length <= GRAPH_ALWAYS_LABEL_MAX_NODES;
  const labelVisible = (d) =>
    alwaysLabel ||
    zoomK >= GRAPH_LABEL_ZOOM ||
    isEgo(d) ||
    (hovered && isConnected(hovered, d)) ||
    (searchMatches && searchMatches.has(d.id));
  const refreshLabels = () =>
    node.selectAll(".graph-label").style("display", (d) => (labelVisible(d) ? null : "none"));
  refreshLabels();

  function applySearch(query) {
    const q = query.toLowerCase().trim();
    searchQuery = q;
    if (!q) {
      searchMatches = null;
      node.transition().duration(200).style("opacity", 1);
      link.transition().duration(200).style("opacity", 0.6);
      node.select("circle").transition().duration(200).attr("r", (d) => d.r);
      refreshLabels();
      return;
    }
    const matches = new Set(nodes.filter((d) => graphNodeMatches(d, q)).map((d) => d.id));
    searchMatches = matches;
    node.transition().duration(200).style("opacity", (d) => (matches.has(d.id) ? 1 : 0.1));
    link
      .transition()
      .duration(200)
      .style("opacity", (l) => (matches.has(l.source.id) || matches.has(l.target.id) ? 1 : 0.1));
    node
      .select("circle")
      .transition()
      .duration(200)
      .attr("r", (d) => (matches.has(d.id) ? d.r + 5 : d.r));
    refreshLabels();
  }
  graphViewHooks = { applySearch };

  let isDragging = false;
  let clickTimer = null;

  node
    .on("mouseover", function (event, d) {
      hovered = d;
      refreshLabels();
      d3.select(this).select("circle").transition().duration(200).attr("r", d.r + 5).attr("fill", graphNodeHoverColor(d));
      node.transition().duration(200).style("opacity", (o) => (isConnected(d, o) ? 1 : 0.1));
      link
        .transition()
        .duration(200)
        .style("opacity", (o) => (o.source.id === d.id || o.target.id === d.id ? 1 : 0.1));
    })
    .on("mouseout", function (event, d) {
      hovered = null;
      d3.select(this).select("circle").transition().duration(200).attr("r", d.r).attr("fill", graphNodeColor(d));
      applySearch(searchQuery); // restores either the search highlight or the plain view
    })
    .on("click", function (event, d) {
      if (isDragging) {
        isDragging = false;
        return;
      }
      // Delay so a double-click (ego network) can cancel opening the record.
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => openEditModal(d.id), GRAPH_CLICK_DELAY_MS);
    })
    .on("dblclick", function (event, d) {
      event.stopPropagation(); // keep d3.zoom's dblclick-to-zoom out of it
      event.preventDefault();
      clearTimeout(clickTimer);
      enterEgoNetwork(d.id);
    });

  simulation.on("tick", () => {
    link
      .attr("x1", (d) => d.source.x)
      .attr("y1", (d) => d.source.y)
      .attr("x2", (d) => d.target.x)
      .attr("y2", (d) => d.target.y);
    node.attr("transform", (d) => `translate(${d.x},${d.y})`);
  });

  function dragstarted(event) {
    isDragging = false;
    if (!event.active) simulation.alphaTarget(0.3).restart();
    event.subject.fx = event.subject.x;
    event.subject.fy = event.subject.y;
  }

  function dragged(event) {
    isDragging = true;
    event.subject.fx = event.x;
    event.subject.fy = event.y;
  }

  function dragended(event) {
    if (!event.active) simulation.alphaTarget(0);
    event.subject.fx = null;
    event.subject.fy = null;
  }

  let userMovedView = false;
  const zoom = d3
    .zoom()
    .scaleExtent([0.05, 4])
    .on("zoom", (event) => {
      if (event.sourceEvent) userMovedView = true; // wheel/drag, not our own fit
      g.attr("transform", event.transform);
      const wasZoomedIn = zoomK >= GRAPH_LABEL_ZOOM;
      zoomK = event.transform.k;
      if (wasZoomedIn !== zoomK >= GRAPH_LABEL_ZOOM) refreshLabels();
    });
  svg.call(zoom);

  // Fit the whole layout into view once it settles (large networks spread
  // far beyond the viewport), unless the user has already zoomed or panned.
  let fitted = false;
  simulation.on("end", () => {
    if (fitted || userMovedView) return; // once per render; "end" refires after every drag
    fitted = true;
    const pad = 40;
    const x0 = d3.min(nodes, (d) => d.x - d.r) - pad;
    const x1 = d3.max(nodes, (d) => d.x + d.r) + pad;
    const y0 = d3.min(nodes, (d) => d.y - d.r - 20) - pad;
    const y1 = d3.max(nodes, (d) => d.y + d.r + 20) + pad;
    const k = Math.min(1.5, width / (x1 - x0), height / (y1 - y0));
    const t = d3.zoomIdentity
      .translate(width / 2, height / 2)
      .scale(k)
      .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    svg.transition().duration(600).call(zoom.transform, t);
  });

  const networkSearchInput = document.getElementById("network-search-input");
  if (networkSearchInput && networkSearchInput.value) {
    applyNetworkSearchHighlight(networkSearchInput.value);
  }
}

// ── 3D (WebGL) renderer ────────────────────────────────────────────
//
// Modelled on humd-editor's graph3d.js (same vendored 3d-force-graph):
// orbit controls, a free 3D force layout, click = fly to the node,
// double-click or ⌘/Ctrl-click = open the record (shift-double-click = ego
// network), Rotate / Zoom / Fit buttons, and a fresh instance per draw that is
// disposed afterwards — WebKit allows only a few WebGL contexts at a time.
// Optional "Time axis" (graph3DTimeAxis): pins each node's height to its year
// (birth, else first attested) and draws year planes + the timespan slab.
// Links, labels and the time axis live in an SVG overlay projected through
// graph2ScreenCoords() (WebGL lines can't be dashed, and the overlay makes it
// into the PNG export).

const GRAPH_3D_LINK_DISTANCE = { family: 30, other: 70 };
const GRAPH_3D_CHARGE = -90;
const GRAPH_3D_FLY_DISTANCE = 160; // camera distance after flying to a node
const GRAPH_3D_FLY_MS = 1000;
const GRAPH_3D_DOUBLE_CLICK_MS = 400;
const GRAPH_3D_FIT_MS = 750;
const GRAPH_3D_MIN_FIT_DISTANCE = 220; // so a small graph isn't shown huge
const GRAPH_3D_ROTATE_SPEED = 0.6;
const GRAPH_3D_HALO_SCALE = 1.45; // see-through sphere around the ego centre
const GRAPH_3D_HALO_OPACITY = 0.25;
const GRAPH_3D_FADED_ALPHA = 0.12;

// Loads the vendored 3d-force-graph UMD bundle (~1.5 MB, includes three.js)
// on first use only, so the page doesn't pay for it unless 3D is opened.
function loadGraph3DLib() {
  if (window.ForceGraph3D) return Promise.resolve(window.ForceGraph3D);
  if (!graph3DLibPromise) {
    graph3DLibPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/3d-force-graph.min.js";
      script.onload = () => resolve(window.ForceGraph3D);
      script.onerror = () => {
        graph3DLibPromise = null; // allow a retry
        script.remove();
        reject(new Error("could not load vendor/3d-force-graph.min.js"));
      };
      document.head.appendChild(script);
    });
  }
  return graph3DLibPromise;
}

// Tears down the current 3D drawing (if any) and gives its WebGL context back.
function stopGraph3D() {
  if (graph3DDrawing) {
    graph3DDrawing.stop();
    graph3DDrawing = null;
  }
}

function rgbaString(hex, alpha) {
  const c = d3.color(hex);
  c.opacity = alpha;
  return c.toString();
}

function updateGraph3DToolbar() {
  const bar = document.getElementById("graph-3d-toolbar");
  if (!bar) return;
  bar.classList.toggle("hidden", graphLayoutMode !== "3d");
  document.getElementById("graph-3d-time").classList.toggle("active", graph3DTimeAxis);
  document.getElementById("graph-3d-rotate").classList.toggle("active", graph3DRotate);
}

function setupGraph3DToolbar() {
  const bar = document.getElementById("graph-3d-toolbar");
  if (!bar || bar._wired) return;
  bar._wired = true;
  document.getElementById("graph-3d-time").addEventListener("click", () => {
    graph3DTimeAxis = !graph3DTimeAxis;
    saveGraphViewPrefs();
    graph3DCameraKey = null; // the layout changes shape: refit
    renderRelationshipGraph();
  });
  document.getElementById("graph-3d-rotate").addEventListener("click", () => {
    graph3DRotate = !graph3DRotate;
    saveGraphViewPrefs();
    updateGraph3DToolbar();
    if (graph3DDrawing) graph3DDrawing.setRotate(graph3DRotate);
  });
  document.getElementById("graph-3d-zoom-in").addEventListener("click", () => graph3DDrawing?.zoomBy(1.3));
  document.getElementById("graph-3d-zoom-out").addEventListener("click", () => graph3DDrawing?.zoomBy(1 / 1.3));
  document.getElementById("graph-3d-fit").addEventListener("click", () => graph3DDrawing?.fit());
}

async function renderRelationshipGraph3D({ nodes, links, egoNode }, token) {
  let ForceGraph3D;
  try {
    ForceGraph3D = await loadGraph3DLib();
  } catch (err) {
    notify(`3D graph unavailable (${err.message}) — showing the 2D graph`, "error");
    graphLayoutMode = "force";
    renderRelationshipGraph();
    return;
  }
  if (token !== graphRenderToken) return;

  // Remember the camera of the drawing being replaced, so a filter or legend
  // change keeps the user's viewpoint (refit only when the ego network or the
  // time axis changes, or the view is opened afresh).
  const cameraKey = `${graphEgoCenter}|${graphEgoHops}|${graph3DTimeAxis}`;
  const previousCamera = graph3DDrawing && graph3DCameraKey === cameraKey ? graph3DDrawing.camera() : null;
  stopGraph3D();
  graph3DCameraKey = cameraKey;

  const wrap = document.getElementById("relationship-graph-3d-wrap");
  const mountRoot = document.getElementById("relationship-graph-3d");
  const overlayEl = document.getElementById("relationship-graph-3d-overlay");
  let width = wrap.clientWidth || 800;
  let height = wrap.clientHeight || 600;
  const el = document.createElement("div");
  el.className = "graph-canvas-3d";
  mountRoot.replaceChildren(el);
  d3.select(overlayEl).attr("width", width).attr("height", height);

  // Size every node as a sphere of radius d.r / 3 (degree-scaled).
  nodes.forEach((n) => (n.radius3d = n.r / 3));

  // Time axis: pin heights to years. Nodes without a year float freely.
  const years = nodes.map((n) => n.year).filter((y) => y !== null);
  const minYear = d3.min(years);
  const maxYear = d3.max(years);
  const halfHeight = Math.max(120, Math.min(400, nodes.length * 3));
  const yearToY =
    graph3DTimeAxis && years.length >= 2 && minYear !== maxYear
      ? d3.scaleLinear().domain([minYear, maxYear]).range([-halfHeight, halfHeight])
      : null;
  nodes.forEach((n) => {
    n.fy = yearToY && n.year !== null ? yearToY(n.year) : undefined;
  });
  // The ego centre stays in the middle (at its own height with the time axis).
  if (egoNode) {
    egoNode.fx = 0;
    egoNode.fz = 0;
    if (!yearToY || egoNode.year === null) egoNode.fy = 0;
  }

  // Interaction state.
  let fg = null;
  let stopped = false;
  let frame = 0;
  let hovered = null;
  let searchMatches = null;
  let neighbourIds = new Set();
  let lastClick = { node: null, time: 0 };
  let fitTimer = null;
  let halo = null;
  const adjacency = new Map(nodes.map((n) => [n.id, new Set()]));
  links.forEach((l) => {
    adjacency.get(graphLinkEndId(l.source)).add(graphLinkEndId(l.target));
    adjacency.get(graphLinkEndId(l.target)).add(graphLinkEndId(l.source));
  });
  const highlightIds = () => (hovered ? neighbourIds : searchMatches);
  const isHighlightedLink = (l, ids) =>
    ids &&
    (ids.has(l.source.id ?? l.source) || ids.has(l.target.id ?? l.target)) &&
    (!hovered || l.source.id === hovered.id || l.target.id === hovered.id);

  const nodeColorFn = (d) => {
    const ids = highlightIds();
    const dim = ids && !ids.has(d.id) ? GRAPH_3D_FADED_ALPHA : 1;
    const base = hovered && d.id === hovered.id ? graphNodeHoverColor(d) : graphNodeColor(d);
    return rgbaString(base, graphNodeBaseOpacity(d) * dim);
  };
  const refreshStyles = () => {
    if (fg) fg.nodeColor(nodeColorFn); // links restyle themselves in the overlay
  };

  const flyTo = (node) => {
    if (!fg || !Number.isFinite(node.x)) return;
    const distance = Math.hypot(node.x, node.y, node.z);
    const k = 1 + GRAPH_3D_FLY_DISTANCE / (distance || 1);
    const position =
      distance < 1
        ? { x: 0, y: 0, z: GRAPH_3D_FLY_DISTANCE }
        : { x: node.x * k, y: node.y * k, z: node.z * k };
    fg.cameraPosition(position, { x: node.x, y: node.y, z: node.z }, GRAPH_3D_FLY_MS);
  };

  // Bring every node into view, from the direction the camera looks from now.
  // Returns false when there is nothing placed yet to fit.
  const fit = (ms = GRAPH_3D_FIT_MS) => {
    const placed = nodes.filter((n) => Number.isFinite(n.x));
    if (!fg || placed.length === 0) return false;
    const mean = (axis) => placed.reduce((sum, n) => sum + n[axis], 0) / placed.length;
    const c = egoNode && !yearToY ? { x: 0, y: 0, z: 0 } : { x: mean("x"), y: mean("y"), z: mean("z") };
    const reach = Math.max(
      ...placed.map((n) => Math.hypot(n.x - c.x, n.y - c.y, n.z - c.z) + n.radius3d),
    );
    const camera = fg.camera();
    const halfFov = (camera.fov * Math.PI) / 360;
    const half = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect));
    const distance = Math.max(GRAPH_3D_MIN_FIT_DISTANCE, (reach / Math.sin(half)) * 1.05);
    const { target } = fg.controls();
    let dir = {
      x: camera.position.x - target.x,
      y: camera.position.y - target.y,
      z: camera.position.z - target.z,
    };
    const length = Math.hypot(dir.x, dir.y, dir.z);
    dir = length > 0 ? { x: dir.x / length, y: dir.y / length, z: dir.z / length } : { x: 0, y: 0, z: 1 };
    fg.cameraPosition(
      { x: c.x + dir.x * distance, y: c.y + dir.y * distance, z: c.z + dir.z * distance },
      c,
      ms,
    );
    return true;
  };

  const zoomBy = (factor) => {
    if (!fg) return;
    const { target } = fg.controls();
    const { position } = fg.camera();
    const towards = (axis) => target[axis] + (position[axis] - target[axis]) / factor;
    fg.cameraPosition(
      { x: towards("x"), y: towards("y"), z: towards("z") },
      { x: target.x, y: target.y, z: target.z },
      300,
    );
  };

  // A larger, see-through sphere around the ego centre, built from the node's
  // own sphere since the library doesn't expose three.js itself.
  const addHalo = (sphere) => {
    halo = new sphere.constructor(sphere.geometry, sphere.material.clone());
    halo.material.color.set("#333333");
    halo.material.transparent = true;
    halo.material.depthWrite = false;
    halo.scale.setScalar(GRAPH_3D_HALO_SCALE);
    halo.raycast = () => {}; // not something to hover
    sphere.add(halo);
  };

  fg = new ForceGraph3D(el, {
    controlType: "orbit",
    rendererConfig: { antialias: true, alpha: true, preserveDrawingBuffer: true },
  })
    .width(width)
    .height(height)
    .backgroundColor("#fafbfc")
    .showNavInfo(false)
    .nodeId("id")
    .nodeRelSize(1)
    .nodeVal((n) => n.radius3d ** 3) // a sphere of radius radius3d
    .nodeResolution(16)
    .nodeOpacity(0.95)
    .nodeColor(nodeColorFn)
    .nodeLabel(() => "")
    .linkLabel(() => "")
    // WebGL lines can't be dashed/dotted, so links are drawn in the SVG
    // overlay instead (still part of the force layout, just not rendered).
    .linkVisibility(false)
    .showPointerCursor((obj) => !!obj)
    .warmupTicks(egoNode ? 300 : 0)
    .cooldownTicks(egoNode ? 100 : 400)
    .onNodeHover((node) => {
      hovered = node || null;
      neighbourIds = node ? new Set([node.id, ...adjacency.get(node.id)]) : new Set();
      refreshStyles();
    })
    // ⌘/Ctrl-click or a double-click opens the record (shift-double-click:
    // its ego network); a single click flies the camera to the node.
    .onNodeClick((node, event) => {
      if (event && (event.metaKey || event.ctrlKey)) {
        openEditModal(node.id);
        return;
      }
      const now = Date.now();
      if (lastClick.node === node && now - lastClick.time < GRAPH_3D_DOUBLE_CLICK_MS) {
        lastClick = { node: null, time: 0 };
        if (event && event.shiftKey) enterEgoNetwork(node.id);
        else openEditModal(node.id);
        return;
      }
      lastClick = { node, time: now };
      flyTo(node);
    });

  fg.d3Force("link").distance((l) =>
    [...RELATIONSHIP_GROUPS.family, "child", "sibling"].includes(l.type)
      ? GRAPH_3D_LINK_DISTANCE.family
      : GRAPH_3D_LINK_DISTANCE.other,
  );
  fg.d3Force("charge").strength(GRAPH_3D_CHARGE);
  const controls = fg.controls();
  controls.autoRotate = graph3DRotate;
  controls.autoRotateSpeed = GRAPH_3D_ROTATE_SPEED;
  fg.graphData({ nodes, links });
  graph3DInstance = fg;

  if (previousCamera) {
    fg.cameraPosition(previousCamera.position, previousCamera.target, 0);
  } else {
    // Fit once the layout has (mostly) settled. The library applies new data
    // asynchronously, so a fit attempted before any node has a position
    // doesn't count — the engine-stop callback tries again.
    let fitted = false;
    const fitOnce = () => {
      if (fitted || !fg) return;
      fitted = fit();
    };
    fg.onEngineStop(fitOnce);
    fitTimer = setTimeout(fitOnce, egoNode ? 300 : 1500);
  }

  function applySearch(query) {
    const q = query.toLowerCase().trim();
    searchMatches = q ? new Set(nodes.filter((d) => graphNodeMatches(d, q)).map((d) => d.id)) : null;
    refreshStyles();
    // A unique match: fly the camera to it.
    if (searchMatches && searchMatches.size === 1) {
      flyTo(nodes.find((d) => searchMatches.has(d.id)));
    }
  }
  graphViewHooks = { applySearch, savePNG: () => saveGraph3DAsPNG(overlayEl) };

  const networkSearchInput = document.getElementById("network-search-input");
  if (networkSearchInput && networkSearchInput.value) {
    applyNetworkSearchHighlight(networkSearchInput.value);
  }

  // SVG overlay, redrawn every animation frame: time axis + year planes and
  // the timespan slab (time-axis mode only), the links, and on-demand labels.
  const overlay = d3.select(overlayEl);
  overlay.selectAll("*").remove();
  const planesG = overlay.append("g");
  const slabG = overlay.append("g");
  const linksG = overlay.append("g");
  const axisG = overlay.append("g");
  const labelsG = overlay.append("g");
  const alwaysLabel = nodes.length <= GRAPH_ALWAYS_LABEL_MAX_NODES;
  const yearTicks = yearToY ? yearToY.ticks(8).filter(Number.isInteger) : [];

  function drawOverlay() {
    if (nodes.length === 0) {
      overlay
        .selectAll("text.graph-empty")
        .data([0])
        .join("text")
        .attr("class", "graph-empty")
        .attr("x", width / 2)
        .attr("y", height / 2)
        .attr("text-anchor", "middle")
        .attr("font-family", "sans-serif")
        .attr("fill", "#999")
        .text("No relationships in this category");
      return;
    }
    const placed = nodes.filter((n) => Number.isFinite(n.x));
    if (!placed.length) return;
    const project = (x, y, z) => fg.graph2ScreenCoords(x, y, z);

    if (yearToY) {
      const pad = 20;
      const minX = d3.min(placed, (n) => n.x) - pad;
      const maxX = d3.max(placed, (n) => n.x) + pad;
      const minZ = d3.min(placed, (n) => n.z) - pad;
      const maxZ = d3.max(placed, (n) => n.z) + pad;
      const planePoints = (y) =>
        [
          [minX, y, minZ],
          [maxX, y, minZ],
          [maxX, y, maxZ],
          [minX, y, maxZ],
        ]
          .map(([x, yy, z]) => project(x, yy, z))
          .map((p) => `${p.x},${p.y}`)
          .join(" ");

      planesG
        .selectAll("polygon")
        .data(yearTicks)
        .join("polygon")
        .attr("points", (t) => planePoints(yearToY(t)))
        .attr("fill", "none")
        .attr("stroke", "#c5ccd3")
        .attr("stroke-width", 0.7)
        .attr("stroke-dasharray", "3,3");
      axisG
        .selectAll("text")
        .data(yearTicks)
        .join("text")
        .each(function (t) {
          const p = project(minX, yearToY(t), maxZ);
          d3.select(this).attr("x", p.x - 6).attr("y", p.y + 3);
        })
        .attr("text-anchor", "end")
        .attr("font-size", "10px")
        .attr("font-family", "sans-serif")
        .attr("fill", "#7a8691")
        .text((t) => t);

      const slab = timespanFilterIsActive()
        ? [
            yearToY(Math.max(minYear, Math.min(maxYear, timespanFrom))),
            yearToY(Math.max(minYear, Math.min(maxYear, timespanTo))),
          ]
        : [];
      slabG
        .selectAll("polygon")
        .data(slab)
        .join("polygon")
        .attr("points", (y) => planePoints(y))
        .attr("fill", "rgba(90,157,181,0.10)")
        .attr("stroke", "rgba(90,157,181,0.6)")
        .attr("stroke-width", 1);
    }

    // Links, styled per relationship type (graphLinkStyle)
    const ids = highlightIds();
    linksG
      .selectAll("line")
      .data(links)
      .join("line")
      .each(function (l) {
        if (!Number.isFinite(l.source.x) || !Number.isFinite(l.target.x)) return;
        const a = project(l.source.x, l.source.y, l.source.z);
        const b = project(l.target.x, l.target.y, l.target.z);
        d3.select(this).attr("x1", a.x).attr("y1", a.y).attr("x2", b.x).attr("y2", b.y);
      })
      .attr("stroke", (l) => l.color)
      .attr("stroke-width", (l) =>
        ids && isHighlightedLink(l, ids) ? 2.5 : l.inferred ? 1 : l.dash === GRAPH_LINE_DOT ? 2 : 1.6,
      )
      .attr("stroke-linecap", "round")
      .attr("stroke-dasharray", (l) => l.dash)
      .attr("stroke-opacity", (l) =>
        ids ? (isHighlightedLink(l, ids) ? 0.95 : 0.06) : l.inferred ? 0.35 : 0.75,
      );

    // Labels on demand, just below each sphere however near it is: always for
    // small graphs, the ego centre, hovered node + neighbours, search matches,
    // and nodes close to the camera.
    const cam = fg.camera().position;
    const labelled = placed
      .filter(
        (n) =>
          alwaysLabel ||
          (egoNode && n.id === egoNode.id) ||
          (ids && ids.has(n.id)) ||
          Math.hypot(cam.x - n.x, cam.y - n.y, cam.z - n.z) < GRAPH_3D_LABEL_DISTANCE,
      )
      .slice(0, GRAPH_3D_MAX_LABELS);
    labelsG
      .selectAll("g")
      .data(labelled, (n) => n.id)
      .join((enter) => {
        const g = enter.append("g").attr("text-anchor", "middle").attr("font-family", "sans-serif");
        const textHalo = (sel) =>
          sel.attr("stroke", "#fafbfc").attr("stroke-width", 3).attr("paint-order", "stroke");
        g.append("text").attr("class", "n").attr("font-size", "11px").attr("font-weight", "600").attr("fill", "#333").call(textHalo);
        g.append("text").attr("class", "d").attr("font-size", "9px").attr("fill", "#666").attr("dy", 11).call(textHalo);
        return g;
      })
      .each(function (n) {
        const p = project(n.x, n.y, n.z);
        const top = project(n.x, n.y + n.radius3d, n.z);
        const below = Math.hypot(top.x - p.x, top.y - p.y) + 12;
        const g = d3.select(this).attr("transform", `translate(${p.x},${p.y + below})`);
        g.select("text.n").text(n.name);
        g.select("text.d").text(n.details);
      })
      .attr("opacity", (n) => graphNodeBaseOpacity(n) * (ids && !ids.has(n.id) ? 0.3 : 1));
  }

  // Each frame: redraw the overlay, give the ego centre its halo, and stop
  // everything once the 3D view is no longer visible (another sub-view or the
  // table) — renderRelationshipGraph() draws it afresh when it's reopened.
  const everyFrame = () => {
    if (stopped) return;
    if (wrap.offsetParent === null) {
      stopGraph3D();
      return;
    }
    frame = requestAnimationFrame(everyFrame);
    drawOverlay();
    if (egoNode && egoNode.__threeObj && halo?.parent !== egoNode.__threeObj) addHalo(egoNode.__threeObj);
    if (halo) {
      const ids = highlightIds();
      halo.material.opacity =
        ids && !ids.has(egoNode.id) ? GRAPH_3D_FADED_ALPHA * GRAPH_3D_HALO_OPACITY : GRAPH_3D_HALO_OPACITY;
    }
  };

  const resize = new ResizeObserver(() => {
    if (!fg || !wrap.clientWidth || !wrap.clientHeight) return;
    width = wrap.clientWidth;
    height = wrap.clientHeight;
    fg.width(width).height(height);
    d3.select(overlayEl).attr("width", width).attr("height", height);
  });
  resize.observe(wrap);

  graph3DDrawing = {
    stop() {
      stopped = true;
      clearTimeout(fitTimer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      if (fg) {
        // Give the WebGL context back: WebKit allows only a few at a time.
        const renderer = fg.renderer();
        try {
          fg._destructor();
          renderer.dispose();
          renderer.forceContextLoss();
        } catch (err) {
          console.warn("3D graph cleanup:", err);
        }
        fg = null;
      }
      graph3DInstance = null;
      el.remove();
      overlay.selectAll("*").remove();
    },
    camera() {
      if (!fg) return null;
      const { x, y, z } = fg.camera().position;
      const { target } = fg.controls();
      return { position: { x, y, z }, target: { x: target.x, y: target.y, z: target.z } };
    },
    fit: () => fit(),
    zoomBy,
    setRotate(on) {
      if (fg) fg.controls().autoRotate = on;
    },
  };
  everyFrame();
}

// ── PNG export ─────────────────────────────────────────────────────

function downloadCanvasAsPNG(canvas) {
  const downloadLink = document.createElement("a");
  downloadLink.href = canvas.toDataURL("image/png");
  downloadLink.download = `relationship-network-${new Date().toISOString().split("T")[0]}.png`;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  notify("Graph saved as PNG", "success");
}

// Draws an SVG element onto a 2D canvas context, scaled to (w, h).
function drawSvgOnCanvas(svgEl, ctx, w, h) {
  return new Promise((resolve, reject) => {
    const svgString = new XMLSerializer().serializeToString(svgEl);
    const url = URL.createObjectURL(new Blob([svgString], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("could not render SVG"));
    };
    img.src = url;
  });
}

function saveGraphAsPNG() {
  if (graphLayoutMode === "3d" && graphViewHooks && graphViewHooks.savePNG) {
    graphViewHooks.savePNG();
    return;
  }
  const svg = document.getElementById("relationship-graph");
  const container = document.getElementById("relationship-graph-container");
  const width = parseInt(svg.getAttribute("width") || container.clientWidth || 800, 10);
  const height = parseInt(svg.getAttribute("height") || container.clientHeight || 600, 10);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, height);

  drawSvgOnCanvas(svg, ctx, width, height)
    .then(() => downloadCanvasAsPNG(canvas))
    .catch(() => notify("Failed to save graph as PNG", "error"));
}

// WebGL canvas (needs preserveDrawingBuffer, set at creation) + the SVG
// overlay with year planes and labels, composited at the canvas's pixel size.
function saveGraph3DAsPNG(overlayEl) {
  const glCanvas = graph3DInstance.renderer().domElement;
  const canvas = document.createElement("canvas");
  canvas.width = glCanvas.width;
  canvas.height = glCanvas.height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(glCanvas, 0, 0);
  drawSvgOnCanvas(overlayEl, ctx, canvas.width, canvas.height)
    .then(() => downloadCanvasAsPNG(canvas))
    .catch(() => notify("Failed to save graph as PNG", "error"));
}

function getReciprocalRelationType(type) {
  const reciprocals = {
    married: "married",
    brother: "brother",
    sister: "sister",
    friend: "friend",
    associate: "associate",
    business: "business",
    neighbour: "neighbour",
    other: "other",
    // One-way relationships have no reciprocal.
    // "child" is stored only on the offspring's own record (pointing at the
    // parent) — the parent's side is computed on demand, never written back,
    // so there is nothing to keep in sync and nothing that can desync.
    member: null,
    employed: null,
    child: null,
  };
  return reciprocals[type] !== undefined ? reciprocals[type] : "other";
}

async function updateBidirectionalRelationships(record, oldRelationships = []) {
  const newRels = record.relationships || [];
  const oldRels = oldRelationships || [];

  // Track which relationships to add/remove for each related person
  const updates = {};

  // Process removed relationships
  for (const oldRel of oldRels) {
    const found = newRels.find((r) => r.personUuid === oldRel.personUuid && r.type === oldRel.type);
    if (!found) {
      // Relationship was removed, remove reciprocal (if bidirectional)
      const reciprocalType = getReciprocalRelationType(oldRel.type);
      if (reciprocalType !== null) {
        if (!updates[oldRel.personUuid]) updates[oldRel.personUuid] = { add: [], remove: [] };
        updates[oldRel.personUuid].remove.push({
          personUuid: record.uuid,
          personName: `${record.firstname} ${record.lastname}`,
          type: reciprocalType,
        });
      }
    }
  }

  // Process added/existing relationships
  for (const newRel of newRels) {
    const wasExisting = oldRels.find(
      (r) => r.personUuid === newRel.personUuid && r.type === newRel.type,
    );
    if (!wasExisting) {
      // New relationship, add reciprocal (if bidirectional)
      const reciprocalType = getReciprocalRelationType(newRel.type);
      if (reciprocalType !== null) {
        if (!updates[newRel.personUuid]) updates[newRel.personUuid] = { add: [], remove: [] };
        updates[newRel.personUuid].add.push({
          personUuid: record.uuid,
          personName: `${record.firstname} ${record.lastname}`,
          type: reciprocalType,
        });
      }
    }
  }

  // Apply updates to related persons
  for (const [uuid, changes] of Object.entries(updates)) {
    const relatedPerson = await apiGet(uuid);
    if (!relatedPerson) continue;

    let rels = relatedPerson.relationships || [];

    // Remove relationships
    for (const toRemove of changes.remove) {
      rels = rels.filter(
        (r) => !(r.personUuid === toRemove.personUuid && r.type === toRemove.type),
      );
    }

    // Add relationships (avoid duplicates)
    for (const toAdd of changes.add) {
      const exists = rels.find((r) => r.personUuid === toAdd.personUuid && r.type === toAdd.type);
      if (!exists) {
        rels.push(toAdd);
      }
    }

    // Save updated related person
    relatedPerson.relationships = rels;
    relatedPerson.modifiedAt = now();
    await apiPut(relatedPerson);
  }
}

function validateRelationships(record) {
  const warnings = [];
  const rels = record.relationships || [];

  // Check for self-reference
  rels.forEach((rel) => {
    if (rel.personUuid === record.uuid) {
      warnings.push(`Warning: Person cannot have a relationship with themselves (${rel.type})`);
    }
  });

  // Check for duplicate relationships
  const seen = new Set();
  rels.forEach((rel) => {
    const key = `${rel.personUuid}:${rel.type}`;
    if (seen.has(key)) {
      warnings.push(`Warning: Duplicate ${rel.type} relationship with ${rel.personName}`);
    }
    seen.add(key);
  });

  return warnings;
}

// ── Notes field — Milkdown rich-text (WYSIWYG) editor ────────────────
//
// #field-notes (a hidden textarea) stays the actual form field: populateForm/
// clearForm set its value, savePerson()/collectRecord read it. Milkdown is
// mounted over #field-notes-editor and keeps that textarea's value in sync on
// every edit (via onChange below), so nothing else in the save path needs to
// know a WYSIWYG editor is involved. The bundle (src/vendor/milkdown.bundle.js,
// built from tools/wysiwyg-build/ — see that folder's README) is loaded lazily,
// on first use, rather than at boot, since most sessions open the modal anyway
// but shouldn't pay for it before they do.
let notesEditorHandle = null;
let notesEditorPromise = null;
let notesEditorPendingValue = null;

function ensureNotesEditor() {
  if (notesEditorHandle) return notesEditorHandle;
  if (!notesEditorPromise) {
    notesEditorPromise = import("../vendor/milkdown.bundle.js")
      .then(({ createEditor }) =>
        createEditor({
          root: document.getElementById("field-notes-editor"),
          value: document.getElementById("field-notes").value,
          onChange: (markdown) => {
            document.getElementById("field-notes").value = markdown;
          },
        }),
      )
      .then((handle) => {
        notesEditorHandle = handle;
        if (notesEditorPendingValue !== null) {
          handle.setMarkdown(notesEditorPendingValue, { silent: true });
          notesEditorPendingValue = null;
        }
        return handle;
      })
      .catch((err) => {
        notesEditorPromise = null; // allow a retry on the next modal open
        console.error("Failed to load the Notes rich-text editor:", err);
        // Fall back to the plain textarea so Notes is still editable.
        document.getElementById("field-notes").classList.remove("hidden");
        notify("Rich-text editor failed to load; falling back to plain text for Notes.", "error");
      });
  }
  return notesEditorPromise;
}

// Mirrors a programmatic change to #field-notes (new/edit modal opening) into
// the WYSIWYG view. Queues the value instead if the editor hasn't finished
// loading yet (ensureNotesEditor already reads #field-notes.value as its
// initial content in that case, so this only matters for a second call that
// arrives before the first mount resolves).
function syncNotesEditor(markdown) {
  if (notesEditorHandle) {
    notesEditorHandle.setMarkdown(markdown || "", { silent: true });
  } else {
    notesEditorPendingValue = markdown || "";
    ensureNotesEditor();
  }
}

async function openNewModal() {
  await Promise.all([
    populateFieldSuggestions("city"),
    populateFieldSuggestions("profession"),
    populateFieldSuggestions("origin"),
    populateFieldSuggestions("religion"),
    populateFieldSuggestions("bornin"),
    populateFieldSuggestions("diedin"),
  ]);

  editingUUID = null;
  clearForm();
  // Set default values after clearing.
  document.getElementById("field-entity-type").value = "person";
  document.getElementById("field-gender").value = "M";
  // Default to one Livorno residence — the primary city of residence assumed
  // throughout this research project — rather than an empty list.
  document
    .getElementById("residence-container")
    .appendChild(makeResidenceItem({ city: "Livorno" }));
  document.getElementById("modal-title").textContent = "New Entity";
  document.getElementById("btn-delete-person").classList.add("hidden");
  document.getElementById("btn-history-person").classList.add("hidden");
  document.getElementById("btn-copy-link").classList.add("hidden");
  document.getElementById("btn-save-person").style.display = "block";
  document.getElementById("person-modal").classList.remove("hidden");

  // Re-enable all inputs for new modal
  const modal = document.getElementById("person-modal");
  modal.querySelectorAll("input, select, textarea").forEach((input) => {
    input.disabled = false;
  });
  modal.querySelectorAll(".btn-secondary, .remove-item").forEach((btn) => {
    btn.disabled = false;
    btn.style.opacity = "1";
  });
}

async function populateFieldSuggestions(fieldName) {
  const datalistId = `${fieldName}-suggestions`;
  const datalist = document.getElementById(datalistId);
  if (!datalist) return;

  // Fetch all records and collect unique values for the given field.
  // "city" lives inside each record's residence array now, not as a single
  // flat field, so it can contribute more than one value per record.
  const records = await apiGetAll().catch(() => []);
  const values = new Set();
  records.forEach((r) => {
    const rawValues = fieldName === "city" ? (r.residence || []).map((res) => res.city) : [r[fieldName]];
    rawValues.forEach((val) => {
      if (val && String(val).trim()) {
        const trimmed = String(val).trim();
        // Add the whole value
        values.add(trimmed);
        // For place fields (city, bornin, diedin) and origin, also add individual segments
        if (["city", "bornin", "diedin", "origin"].includes(fieldName)) {
          trimmed.split(/[/;,]/).forEach((seg) => {
            const segTrimmed = seg.trim();
            if (segTrimmed) values.add(segTrimmed);
          });
        }
      }
    });
  });

  // Sort and populate the datalist.
  const sorted = Array.from(values).sort();
  datalist.innerHTML = sorted.map((val) => `<option value="${escapeHtml(val)}"></option>`).join("");
}

async function openEditModal(uuid) {
  await Promise.all([
    populateFieldSuggestions("city"),
    populateFieldSuggestions("profession"),
    populateFieldSuggestions("origin"),
    populateFieldSuggestions("religion"),
    populateFieldSuggestions("bornin"),
    populateFieldSuggestions("diedin"),
  ]);

  const record = await apiGet(uuid);
  if (!record) return;
  editingUUID = uuid;

  const s = loadSettings();

  const entityTypeLabel = ENTITY_TYPES[record.entityType || "person"];

  document.getElementById("modal-title").textContent = `Edit ${entityTypeLabel}`;
  document.getElementById("btn-delete-person").classList.remove("hidden");
  document.getElementById("btn-history-person").classList.remove("hidden");
  document.getElementById("btn-copy-link").classList.remove("hidden");
  document.getElementById("btn-save-person").style.display = "block";

  populateForm(record);
  document.getElementById("person-modal").classList.remove("hidden");

  const modal = document.getElementById("person-modal");

  modal.querySelectorAll("input, select, textarea").forEach((input) => {
    input.disabled = false;
  });
  modal.querySelectorAll(".btn-secondary, .remove-item").forEach((btn) => {
    btn.disabled = false;
    btn.style.opacity = "1";
  });
}

function clearForm() {
  [
    "entity-type",
    "lastname",
    "firstname",
    "patronymic",
    "gender",
    "profession",
    "origin",
    "lasting",
    "mocosince",
    "religion",
    "yob",
    "bornin",
    "yod",
    "diedin",
    "notes",
  ].forEach((f) => {
    const el = document.getElementById(`field-${f}`);
    if (el) el.value = "";
  });
  document.getElementById("lastname-variations-container").innerHTML = "";
  document.getElementById("firstname-variations-container").innerHTML = "";
  document.getElementById("residence-container").innerHTML = "";
  document.getElementById("zotero-container").innerHTML = "";
  document.getElementById("archief-container").innerHTML = "";
  document.getElementById("relationships-container").innerHTML = "";
  syncNotesEditor("");
}

function populateForm(r) {
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
  };
  set("field-entity-type", r.entityType || "person");
  set("field-lastname", r.lastname);
  set("field-firstname", r.firstname);
  set("field-patronymic", r.patronymic);
  set("field-gender", r.gender);
  set("field-profession", r.profession);
  set("field-origin", r.origin);
  // set("field-lasting", r.lasting);
  set("field-mocosince", r.mocosince);
  set("field-religion", r.religion);
  set("field-yob", r.yob);
  set("field-bornin", r.bornin);
  set("field-yod", r.yod);
  set("field-diedin", r.diedin);
  set("field-notes", r.notes);
  syncNotesEditor(r.notes);

  // Update form labels based on entity type
  updateFieldLabelsForEntityType(r.entityType || "person");

  const lvc = document.getElementById("lastname-variations-container");
  lvc.innerHTML = "";
  (r.lastnameVariations || []).forEach((v) => lvc.appendChild(makeVariationItem(v)));

  const fvc = document.getElementById("firstname-variations-container");
  fvc.innerHTML = "";
  (r.firstnameVariations || []).forEach((v) => fvc.appendChild(makeVariationItem(v)));

  const rsc = document.getElementById("residence-container");
  rsc.innerHTML = "";
  (r.residence || []).forEach((res) => rsc.appendChild(makeResidenceItem(res)));

  const zc = document.getElementById("zotero-container");
  zc.innerHTML = "";
  (r.zotero || []).forEach((ref) => zc.appendChild(makeRefItem(ref)));

  const ac = document.getElementById("archief-container");
  ac.innerHTML = "";
  (r.archief || []).forEach((ref) => ac.appendChild(makeRefItem(ref)));

  const rc = document.getElementById("relationships-container");
  rc.innerHTML = "";
  (r.relationships || []).forEach((rel) => rc.appendChild(makeRelationshipItem(rel)));
}

function updateFieldLabelsForEntityType(entityType) {
  const lastnameLabel = document.querySelector('label[for="field-lastname"]');
  const firstnameLabel = document.querySelector('label[for="field-firstname"]');
  const genderField = document.getElementById("field-gender").parentElement;

  if (entityType === "person") {
    if (lastnameLabel) lastnameLabel.textContent = "Lastname";
    if (firstnameLabel) firstnameLabel.textContent = "Firstname";
    genderField.style.display = "block";
  } else {
    if (lastnameLabel) lastnameLabel.textContent = "Name";
    if (firstnameLabel) firstnameLabel.textContent = "Firstname (optional)";
    genderField.style.display = "none";
  }
}

async function savePerson() {
  const lastname = document.getElementById("field-lastname").value.trim();
  const firstname = document.getElementById("field-firstname").value.trim();
  if (!lastname) {
    notify("Lastname is required.", "error");
    return;
  }

  const isNew = !editingUUID;
  const ts = now();
  const existing = editingUUID ? await apiGet(editingUUID) : null;
  const oldRelationships = existing?.relationships || [];

  const record = {
    uuid: editingUUID || generateUUID(),
    createdAt: existing?.createdAt || ts,
    modifiedAt: ts,
    deletedAt: existing?.deletedAt || null,

    entityType: document.getElementById("field-entity-type").value,
    lastname,
    lastnameVariations: collectVariations("lastname-variations-container"),
    firstname,
    firstnameVariations: collectVariations("firstname-variations-container"),
    patronymic: document.getElementById("field-patronymic").value.trim(),
    gender: document.getElementById("field-gender").value,
    residence: collectResidences("residence-container"),
    profession: document.getElementById("field-profession").value.trim(),
    origin: document.getElementById("field-origin").value.trim(),
    // lasting: document.getElementById("field-lasting").value.trim(),
    mocosince: document.getElementById("field-mocosince").value.trim(),
    religion: document.getElementById("field-religion").value.trim(),
    yob: document.getElementById("field-yob").value.trim(),
    bornin: document.getElementById("field-bornin").value.trim(),
    yod: document.getElementById("field-yod").value.trim(),
    diedin: document.getElementById("field-diedin").value.trim(),
    notes: document.getElementById("field-notes").value.trim(),
    relationships: collectRelationships("relationships-container"),
    zotero: collectRefs("zotero-container"),
    archief: collectRefs("archief-container"),
  };

  // Validate relationships
  const warnings = validateRelationships(record);
  if (warnings.length > 0) {
    const proceed = await showDialog("Relationship Warnings", warnings.join("\n\n"), [
      { label: "Save Anyway", cls: "btn-primary", value: true },
      { label: "Go Back", cls: "btn-secondary", value: false },
    ]);
    if (!proceed) return;
  }

  // Update bidirectional relationships
  await updateBidirectionalRelationships(record, oldRelationships);

  await apiPut(record);
  document.getElementById("person-modal").classList.add("hidden");
  notify(isNew ? "Person created." : "Person updated.", "success");
  await refreshRecords(document.getElementById("search-input").value);
}

async function deletePerson() {
  if (!editingUUID) return;
  const confirmed = await showDialog(
    "Delete Person",
    "Mark this record as deleted? It will be hidden but kept in the database.",
    [
      { label: "Cancel", cls: "btn-secondary", value: false },
      { label: "Mark as Deleted", cls: "btn-danger", value: true },
    ],
  );
  if (!confirmed) return;

  await apiSoftDelete(editingUUID);
  document.getElementById("person-modal").classList.add("hidden");
  notify("Record marked as deleted.", "info");
  await refreshRecords(document.getElementById("search-input").value);
}

// Format a backup timestamp (UTC "YYYYMMDDThhmmss…") into a readable local date.
function formatStamp(stamp) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(stamp || "");
  if (!m) return stamp || "";
  const [, y, mo, d, h, mi, s] = m;
  return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)).toLocaleString();
}

// Show the saved versions of a record and let the user restore one.
async function showVersionHistory(uuid) {
  if (!uuid) return;
  const modal = document.getElementById("version-history-modal");
  const results = document.getElementById("version-history-results");
  results.innerHTML = '<p style="color:var(--mid-grey);">Loading…</p>';
  modal.classList.remove("hidden");

  let versions;
  try {
    versions = await apiListVersions(uuid);
  } catch (err) {
    results.innerHTML = `<p style="color:var(--mid-grey);">Error loading versions: ${escapeHtml(err.message)}</p>`;
    return;
  }

  if (!versions || !versions.length) {
    results.innerHTML = '<p style="color:var(--mid-grey);">No previous versions saved yet.</p>';
    return;
  }

  results.innerHTML = "";
  versions.forEach((v) => {
    const item = document.createElement("div");
    item.className = "version-item";
    const deletedBadge = v.deleted ? '<span class="tag">deleted</span>' : "";
    item.innerHTML = `
      <div class="version-info">
        <div class="version-when">${escapeHtml(formatStamp(v.timestamp))}</div>
        <div class="version-name">${escapeHtml(v.name) || "—"} ${deletedBadge}</div>
      </div>
      <button class="btn-secondary btn-small version-restore">Restore</button>
    `;
    item.querySelector(".version-restore").addEventListener("click", async () => {
      if (!confirm(
        `Restore the version from ${formatStamp(v.timestamp)}?\n\n` +
        "The current version is saved as a new backup first, so this can be undone.",
      )) return;
      try {
        await apiRestoreVersion(uuid, v.timestamp);
      } catch (err) {
        notify("Restore failed: " + err.message, "error");
        return;
      }
      modal.classList.add("hidden");
      notify("Version restored.", "success");
      await openEditModal(uuid); // reload the form with the restored data
      await refreshRecords(document.getElementById("search-input").value);
    });
    results.appendChild(item);
  });
}

