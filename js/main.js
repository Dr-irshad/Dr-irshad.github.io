const LAST_UPDATED = "2026-12-07";

const COUNTER_URL = "";

const publicationsUrl = new URL("../data/publications.json", import.meta.url);

const state = {
  items: [],
  filter: "all",
  lastFocus: null,
};

const listEl = document.querySelector("#publication-list");
const modal = document.querySelector("#abstract-modal");
const modalTitle = document.querySelector("#abstract-title");
const modalKicker = document.querySelector("#abstract-kicker");
const modalAuthors = document.querySelector("#abstract-authors");
const modalBody = document.querySelector("#abstract-body");

initNav();
initScrollSpy();
initUpdated();
initCounter();
initModal();
loadPublications();

function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;

  const setHeaderHeight = () => {
    const header = document.querySelector(".site-header");
    if (header) {
      document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
    }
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
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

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

function renderPublications() {
  listEl.innerHTML = "";
  const visible = state.items.filter((item) => state.filter === "all" || item.kind === state.filter);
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
  if (item.kind === "publication") {
    const citation = document.createElement("p");
    citation.className = "citation";
    citation.innerHTML = `<span class="cite-num">${publicationNumber}.</span> ${citationHtml(item)}`;
    body.append(citation);
    article.append(body);
    return article;
  }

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
  venue.textContent = [item.venue, item.year].filter(Boolean).join(", ");
  meta.appendChild(venue);
  if (item.status) {
    const badge = document.createElement("span");
    const inReview = ["Under review", "With Editor", "Final peer review", "Co-author revision"].includes(item.status);
    badge.className = "badge" + (inReview ? " badge-review" : "");
    badge.textContent = item.status;
    meta.appendChild(badge);
  }

  const summary = document.createElement("p");
  summary.className = "summary";
  summary.textContent = item.summary || "";

  const actions = document.createElement("div");
  actions.className = "actions";
  const links = item.links || {};
  addLink(actions, links.paper, "Paper / Article");
  addLink(actions, links.code, "Code");
  if (links.project && links.project !== links.code) addLink(actions, links.project, "Project Page");

  const abstractButton = document.createElement("button");
  abstractButton.type = "button";
  abstractButton.className = "pill";
  abstractButton.textContent = "Abstract";
  abstractButton.addEventListener("click", () => openAbstract(item, abstractButton));
  actions.appendChild(abstractButton);

  body.append(title, authors, meta, summary, actions);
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

function initModal() {
  if (!modal) return;
  modal.querySelectorAll("[data-close]").forEach((node) => {
    node.addEventListener("click", closeAbstract);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeAbstract();
  });
}

function openAbstract(item, trigger) {
  state.lastFocus = trigger;
  modalKicker.textContent = [item.status, item.venue, item.year].filter(Boolean).join(" · ");
  modalTitle.textContent = item.title;
  modalAuthors.innerHTML = formatAuthors(item.authors || []);
  modalBody.textContent = item.abstract || item.summary || "";
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function closeAbstract() {
  modal.hidden = true;
  document.body.style.overflow = "";
  if (state.lastFocus) state.lastFocus.focus();
}
