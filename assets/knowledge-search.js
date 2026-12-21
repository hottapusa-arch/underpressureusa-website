(() => {
  "use strict";

  const indexUrl = new URL("knowledge-search-index.json", document.currentScript.src);
  const stopWords = new Set(["a", "an", "and", "are", "can", "does", "for", "how", "in",
    "is", "it", "of", "on", "or", "the", "to", "what", "when", "where", "why", "with", "you"]);
  const normalize = (value) => value.toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

  function singular(word) {
    if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
    if (word.length > 4 && /(?:ch|sh|ss|x)es$/.test(word)) return word.slice(0, -2);
    if (word.length > 3 && /[^su]s$/.test(word) && !word.endsWith("cs")) return word.slice(0, -1);
    return word;
  }

  const words = (value) => normalize(value).split(" ").filter(Boolean).map(singular);
  const phrase = (value) => words(value).join(" ");
  const hasPhrase = (value, query) => ` ${value} `.includes(` ${query} `);

  let index;
  function getIndex() {
    if (!index) {
      index = fetch(indexUrl).then((response) => {
        if (!response.ok) throw new Error("Search index unavailable");
        return response.json();
      }).then((records) => records.map((record) => {
        const title = words(record.title);
        const aliases = (Array.isArray(record.aliases) ? record.aliases : []).map(phrase);
        return {
          ...record,
          titlePhrase: title.join(" "),
          titleTerms: new Set(title),
          tags: new Set(aliases.join(" ").split(" ")),
          aliases,
          headingTerms: new Set(words(record.headings)),
          descriptionTerms: new Set(words(record.description)),
          bodyTerms: new Set(words(record.body)),
        };
      })).catch((error) => {
        index = null;
        throw error;
      });
    }
    return index;
  }

  function rank(records, query) {
    const full = phrase(query);
    const tokens = [...new Set(words(query).filter((word) => !stopWords.has(word)))];
    if (!tokens.length) return [];

    return records.flatMap((record) => {
      let score = 0;
      for (const term of tokens) {
        if (record.titleTerms.has(term)) score += 16;
        else if (record.tags.has(term)) score += 12;
        else if (record.headingTerms.has(term)) score += 8;
        else if (record.descriptionTerms.has(term)) score += 5;
        else if (record.bodyTerms.has(term)) score += 1;
        else return [];
      }

      if (record.aliases.includes(full)) score += 90;
      if (record.titlePhrase === full) score += 85;
      else if (hasPhrase(record.titlePhrase, full)) score += 35;
      return [{ record, score }];
    }).sort((a, b) => b.score - a.score || a.record.title.localeCompare(b.record.title));
  }

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function trackSearchEvent(event, surface) {
    if (typeof window.gtag === "function") {
      window.gtag("event", event, { search_surface: surface });
    }
  }

  function searchInterface(prefix, surface) {
    const region = make("div", "ks-search");
    const form = make("form", "ks-form");
    form.setAttribute("role", "search");
    form.setAttribute("aria-label", "Knowledge Center");
    const field = make("input", "ks-input");
    field.id = `${prefix}-query`;
    field.type = "search";
    field.placeholder = "Search articles";
    field.autocomplete = "off";
    field.maxLength = 160;
    field.setAttribute("aria-controls", `${prefix}-results`);
    const label = make("label", "ks-sr-only", "Search Knowledge Center articles");
    label.htmlFor = field.id;
    const submit = make("button", "ks-submit", "Search");
    submit.type = "submit";
    form.append(label, field, submit);
    const status = make("p", "ks-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-atomic", "true");
    const results = make("ul", "ks-results");
    results.id = `${prefix}-results`;
    results.hidden = true;
    region.append(form, status, results);

    let timer;
    let revision = 0;
    let lastTrackedQuery = "";

    // Use the query locally to avoid duplicate counts. Only the surface is sent.
    function trackCompletedSearch(query, hasResults) {
      const normalizedQuery = phrase(query);
      if (normalizedQuery === lastTrackedQuery) return;
      lastTrackedQuery = normalizedQuery;
      trackSearchEvent("kc_search", surface);
      if (!hasResults) trackSearchEvent("kc_search_no_results", surface);
    }

    async function run(focusResult, request) {
      const query = field.value.trim();
      results.replaceChildren();
      results.hidden = true;
      if (!words(query).some((word) => !stopWords.has(word))) {
        if (!query) lastTrackedQuery = "";
        status.textContent = query ? "Try a topic or equipment name." : "";
        return;
      }
      status.textContent = "Searching…";
      try {
        const records = await getIndex();
        if (request !== revision) return;
        const matches = rank(records, query);
        if (focusResult) trackCompletedSearch(query, matches.length > 0);
        const visible = matches.slice(0, 12);
        const list = document.createDocumentFragment();

        for (const { record } of visible) {
          const item = make("li");
          const link = make("a", "ks-result");
          link.href = record.url;
          function trackClick() {
            trackCompletedSearch(query, true);
            trackSearchEvent("kc_search_result_click", surface);
          }
          link.addEventListener("click", trackClick);
          link.addEventListener("auxclick", (event) => {
            if (event.button === 1) trackClick();
          });
          link.append(make("strong", "", record.title));
          if (record.description) link.append(make("span", "", record.description));
          item.append(link);
          list.append(item);
        }

        results.append(list);
        results.hidden = !visible.length;
        if (!visible.length) {
          status.textContent = "No matches. Try a shorter term or a different spelling.";
        } else if (matches.length > visible.length) {
          status.textContent = `Showing the top ${visible.length} of ${matches.length} results`;
        } else {
          status.textContent = matches.length === 1 ? "1 result" : `${matches.length} results`;
        }
        if (records[0]?.savedTool) {
          status.textContent = 'Searching saved Field Tools only. ' + status.textContent;
          index = null; // Retry the full library on the next search after reconnecting.
        }
        if (focusResult && visible.length) results.querySelector("a").focus();
      } catch {
        if (request === revision) status.textContent = "Search couldn’t load. Press Search to try again.";
      }
    }

    function schedule(immediate) {
      clearTimeout(timer);
      const request = ++revision;
      if (immediate) run(true, request);
      else timer = setTimeout(() => run(false, request), 140);
    }

    field.addEventListener("input", () => schedule(false));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      schedule(true);
    });
    return { region, field };
  }

  const hero = document.querySelector(".learn-hero .container");
  if (hero) {
    const inline = searchInterface("ks-inline", "knowledge_center");
    const topicsLink = hero.querySelector('a[href="#topics"]');
    hero.insertBefore(inline.region, topicsLink);
  }

  const nav = document.querySelector("header.site-header nav");
  if (!nav) return;
  const launcher = make("button", "ks-launch");
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Search Knowledge Center");
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.title = "Search Knowledge Center";
  const glass = make("span", "ks-glass");
  glass.setAttribute("aria-hidden", "true");
  launcher.append(glass);

  const dialog = make("dialog", "ks-dialog");
  dialog.setAttribute("aria-labelledby", "ks-dialog-heading");
  dialog.id = "ks-dialog";
  launcher.setAttribute("aria-controls", dialog.id);
  const top = make("div", "ks-dialog-top");
  const heading = make("h2", "", "Search Knowledge Center");
  heading.id = "ks-dialog-heading";
  const close = make("button", "ks-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close search");
  top.append(heading, close);
  const modal = searchInterface("ks-modal", "header");
  dialog.append(top, modal.region);
  document.body.append(dialog);
  nav.classList.add("ks-nav");
  nav.append(launcher);

  launcher.addEventListener("click", () => {
    dialog.showModal();
    modal.field.focus();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => launcher.focus());
})();
