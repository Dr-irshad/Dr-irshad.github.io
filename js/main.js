const LAST_UPDATED = "2026-12-07";

const COUNTER_URL = "";

const publicationsUrl = new URL("../data/publications.json", import.meta.url);

const REVIEW_STATUSES = ["Under review", "With Editor", "Final peer review", "Co-author revision", "In preparation"];
const INDUSTRY_STATUSES = ["Industrial inspection", "Edge video analytics", "Structural inspection", "Worker safety"];

const state = {
  items: [],
  filter: "all",
  lastFocus: null,
  bibtex: "",
};

const listEl = document.querySelector("#publication-list");
const modal = document.querySelector("#abstract-modal");
const modalTitle = document.querySelector("#abstract-title");
const modalKicker = document.querySelector("#abstract-kicker");
const modalAuthors = document.querySelector("#abstract-authors");
const modalBody = document.querySelector("#abstract-body");
const bibtexBlock = document.querySelector("#bibtex-block");
const copyButton = document.querySelector("#copy-bibtex");

initTheme();
initNav();
initScrollSpy();
initUpdated();
initCounter();
initModal();
if (listEl) loadPublications();

function initTheme() {
  const button = document.querySelector(".theme-toggle");
  const root = document.documentElement;
  const apply = (theme) => {
    if (theme === "dark") root.dataset.theme = "dark";
    else delete root.dataset.theme;
    if (!button) return;
    const dark = root.dataset.theme === "dark";
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    button.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.2V2m0 20v-2.2M4.2 12H2m20 0h-2.2M6.1 6.1 4.6 4.6m14.8 14.8-1.5-1.5M17.9 6.1l1.5-1.5M4.6 19.4l1.5-1.5M12 7.2A4.8 4.8 0 1 0 16.8 12 4.8 4.8 0 0 0 12 7.2z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z"/></svg>';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0F172A" : "#F8F9FA");
  };

  apply(root.dataset.theme === "dark" ? "dark" : "light");
  if (!button) return;
  button.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage can be blocked; the toggle still applies for this visit */
    }
    apply(next);
  });
}

function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;

  const setHeaderHeight = () => {
    const header = document.querySelector(".site-header");
    if (header) document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
  };
  setHeaderHeight();
  window.addEventListener("resize", setHeaderHeight);

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  links.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", (event) => {
      const id = link.getAttribute("href");
      if (!id || !id.startsWith("#")) return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      const header = document.querySelector(".site-header");
      const offset = header ? header.offsetHeight + 12 : 72;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
      history.pushState(null, "", id);
    });
  });
}

function initScrollSpy() {
  const links = [...document.querySelectorAll(".nav-links a")];
  const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((link) => {
        link.classList.toggle("is-active", link.getAttribute("href") === `#${visible.target.id}`);
      });
    },
    { rootMargin: "-30% 0px -55% 0px", threshold: [0.1, 0.25, 0.5] }
  );
  sections.forEach((section) => observer.observe(section));
}

function initUpdated() {
  const node = document.querySelector("#last-updated");
  if (!node) return;
  const date = new Date(`${LAST_UPDATED}T00:00:00`);
  node.dateTime = LAST_UPDATED;
  node.textContent = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

async function initCounter() {
  const slot = document.querySelector("#visitor-count");
  if (!slot || !COUNTER_URL) return;
  try {
    const response = await fetch(COUNTER_URL);
    if (!response.ok) return;
    const payload = await response.json();
    const value = payload.value ?? payload.count ?? payload.visits;
    if (value != null) slot.textContent = Number(value).toLocaleString("en-US");
  } catch {
    slot.textContent = "—";
  }
}

async function loadPublications() {
  try {
    const response = await fetch(publicationsUrl);
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    state.items = Array.isArray(data.items) ? data.items : [];
    renderPublications();
    document.querySelectorAll(".filter").forEach((button) => {
      button.addEventListener("click", () => {
        state.filter = button.dataset.filter || "all";
        document.querySelectorAll(".filter").forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        renderPublications();
      });
    });
  } catch {
    listEl.innerHTML = "";
    const note = document.createElement("p");
    note.className = "empty";
    note.textContent =
      "The project list could not be loaded. Open this site through a local server or GitHub Pages so data/publications.json can be fetched. Opening the HTML file directly blocks that request.";
    listEl.appendChild(note);
  }
}

function matches(item) {
  const filter = state.filter;
  if (filter === "all") return true;
  if (filter === "publication") return item.kind === "publication";
  if (filter === "project") return item.kind === "project";
  if (filter === "under-review") return REVIEW_STATUSES.includes(item.status);
  return Array.isArray(item.topics) && item.topics.includes(filter);
}

function renderPublications() {
  listEl.innerHTML = "";
  const visible = state.items.filter(matches);
  if (!visible.length) {
    const note = document.createElement("p");
    note.className = "empty";
    note.textContent = "Nothing in this group yet.";
    listEl.appendChild(note);
    return;
  }

  let currentKind = "";
  let publicationNumber = 0;
  visible.forEach((item) => {
    if (state.filter === "all" && item.kind !== currentKind) {
      currentKind = item.kind;
      const label = document.createElement("h3");
      label.className = "group-label";
      label.textContent = item.kind === "publication" ? "Publications" : "Projects";
      listEl.appendChild(label);
    }
    if (item.kind === "publication") publicationNumber += 1;
    listEl.appendChild(renderCard(item, publicationNumber));
  });
}

function renderCard(item, publicationNumber) {
  const article = document.createElement("article");
  article.className = "pub";
  article.id = item.id;

  if (item.image) {
    const figure = document.createElement("div");
    figure.className = "thumb-wrap";
    const image = document.createElement("img");
    image.className = "thumb";
    image.src = item.image;
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    image.addEventListener("error", () => {
      figure.remove();
      article.classList.add("pub-no-image");
    });
    figure.appendChild(image);
    article.appendChild(figure);
  } else {
    article.classList.add("pub-no-image");
  }

  const body = document.createElement("div");
  body.className = "pub-body";

  const title = document.createElement("h3");
  title.className = "pub-title";
  title.textContent = item.title;

  const authors = document.createElement("p");
  authors.className = "authors";
  authors.innerHTML = formatAuthors(item.authors || []);

  const meta = document.createElement("div");
  meta.className = "meta-row";
  const venue = document.createElement("p");
  venue.className = "venue";
  venue.textContent = [item.venue, item.year].filter(Boolean).join(" · ");
  if (venue.textContent) meta.appendChild(venue);
  if (item.status) {
    const badge = document.createElement("span");
    badge.className = "badge";
    if (REVIEW_STATUSES.includes(item.status)) badge.classList.add("badge-review");
    if (INDUSTRY_STATUSES.includes(item.status)) badge.classList.add("badge-industry");
    badge.textContent = item.status;
    meta.appendChild(badge);
  }

  body.append(title, authors, meta);

  if (item.kind === "publication") {
    const citation = document.createElement("p");
    citation.className = "citation";
    citation.innerHTML = `<span class="cite-num">${publicationNumber}.</span> ${citationHtml(item)}`;
    body.append(citation);
  } else if (item.summary) {
    const summary = document.createElement("p");
    summary.className = "summary";
    summary.textContent = item.summary;
    body.append(summary);
  }

  const actions = document.createElement("div");
  actions.className = "actions";
  const links = item.links || {};
  addLink(actions, links.paper, "Paper");
  addLink(actions, links.code, "Code");
  if (links.demo) addLink(actions, links.demo, "Demo");
  if (links.project && links.project !== links.code) addLink(actions, links.project, "Demo");

  if (item.abstract) {
    const abstractButton = document.createElement("button");
    abstractButton.type = "button";
    abstractButton.className = "pill";
    abstractButton.textContent = "Abstract";
    abstractButton.addEventListener("click", () => openModal(item, abstractButton));
    actions.appendChild(abstractButton);
  }

  const citeButton = document.createElement("button");
  citeButton.type = "button";
  citeButton.className = "pill";
  citeButton.textContent = "Cite";
  citeButton.addEventListener("click", () => openModal(item, citeButton));
  actions.appendChild(citeButton);

  body.append(actions);
  article.append(body);
  return article;
}

function addLink(container, href, label) {
  if (!href) return;
  const link = document.createElement("a");
  link.className = "pill";
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  container.appendChild(link);
}

function citationHtml(item) {
  const authors = formatCiteAuthors(item.authors || []);
  const title = `<em>${escapeHtml(item.title)}</em>`;
  let tail;
  if (item.book) {
    tail = ` In <em>${escapeHtml(item.book)}</em> (${escapeHtml(item.pages || "")}). ${escapeHtml(item.publisher || "")}.`;
  } else {
    const volume = item.volume ? `, ${escapeHtml(item.volume)}` : "";
    tail = ` <strong>${escapeHtml(item.venue || "")}</strong>${volume} (${escapeHtml(item.publisher || "")}).`;
  }
  const cites = item.citations ? ` ${escapeHtml(String(item.citations))} citations.` : "";
  const paper = item.links && item.links.paper
    ? ` <a href="${escapeHtml(item.links.paper)}" target="_blank" rel="noopener noreferrer">Link</a>.`
    : "";
  const role = item.role ? ` <em>(${escapeHtml(item.role)})</em>` : "";
  return `${authors} (${escapeHtml(item.year || "")}). ${title}.${tail}${cites}${paper}${role}`;
}

function formatCiteAuthors(authors) {
  const parts = authors.map((name) => {
    const safe = escapeHtml(name);
    return /irshad|ibrahim/i.test(name) ? `<strong>${safe}</strong>` : safe;
  });
  if (parts.length <= 1) return parts.join("");
  if (authors[authors.length - 1] === "et al.") return parts.join(", ");
  return `${parts.slice(0, -1).join(", ")}, & ${parts[parts.length - 1]}`;
}

function formatAuthors(authors) {
  return authors
    .map((name) => {
      const safe = escapeHtml(name);
      return /irshad|ibrahim/i.test(name) ? `<strong>${safe}</strong>` : safe;
    })
    .join(", ");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function bibtex(item) {
  const key = String(item.id || "item").replace(/[^a-z0-9]+/gi, "");
  const authors = (item.authors || []).join(" and ");
  const fields = [
    ["title", item.title],
    ["author", authors],
    ["year", item.year],
  ];
  if (item.kind === "publication" && item.book) {
    fields.push(["booktitle", item.book], ["pages", String(item.pages || "").replace(/^pp\.\s*/, "")], ["publisher", item.publisher]);
    return entry("incollection", key, fields, item.links && item.links.paper);
  }
  if (item.kind === "publication") {
    fields.push(["journal", item.venue], ["volume", item.volume], ["publisher", item.publisher]);
    return entry("article", key, fields, item.links && item.links.paper);
  }
  fields.push(["howpublished", item.links && item.links.code ? item.links.code : item.venue], ["note", item.status]);
  return entry("misc", key, fields, item.links && (item.links.paper || item.links.code));
}

function entry(type, key, fields, url) {
  const lines = fields
    .filter(([, value]) => value)
    .map(([name, value]) => `  ${name} = {${String(value).replace(/[{}]/g, "")}}`);
  if (url) lines.push(`  url = {${url}}`);
  return `@${type}{${key},\n${lines.join(",\n")}\n}`;
}

function initModal() {
  if (!modal) return;
  modal.querySelectorAll("[data-close]").forEach((node) => {
    node.addEventListener("click", closeModal);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });
  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(state.bibtex);
      } catch {
        const area = document.createElement("textarea");
        area.value = state.bibtex;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      copyButton.textContent = "Copied";
      copyButton.classList.add("is-copied");
      window.setTimeout(() => {
        copyButton.textContent = "Copy BibTeX";
        copyButton.classList.remove("is-copied");
      }, 1400);
    });
  }
}

function openModal(item, trigger) {
  state.lastFocus = trigger;
  state.bibtex = bibtex(item);
  modalKicker.textContent = [item.status, item.venue, item.year].filter(Boolean).join(" · ");
  modalTitle.textContent = item.title;
  modalAuthors.innerHTML = formatAuthors(item.authors || []);
  modalBody.textContent = item.abstract || item.summary || "";
  bibtexBlock.textContent = state.bibtex;
  copyButton.textContent = "Copy BibTeX";
  copyButton.classList.remove("is-copied");
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  if (state.lastFocus) state.lastFocus.focus();
}
