const STORAGE_KEY = "findit-notices";
const API_URL = window.FETCHBACK_API_URL || "../backend/api/notices.php";
const categories = ["Personal Accessories", "Electronics", "Documents", "Keys", "Clothing", "Other"];
const seedNotices = [
  { id: "notice-001", title: "Black leather wallet", status: "lost", category: "Personal Accessories", description: "A slim black wallet with a small silver clasp. It may have been left near the library entrance.", location: "University Library", incidentDate: "2026-10-30", image: null, createdAt: "2026-10-30T10:00:00Z", resolved: false },
  { id: "notice-002", title: "Wireless earbuds case", status: "found", category: "Electronics", description: "White charging case found on a bench near the east gate. The earbuds were not inside.", location: "East Gate", incidentDate: "2026-10-29", image: null, createdAt: "2026-10-29T14:30:00Z", resolved: false },
  { id: "notice-003", title: "Blue canvas backpack", status: "lost", category: "Clothing", description: "Navy-blue canvas backpack with a stitched mountain patch and two front pockets.", location: "Riverside Park", incidentDate: "2026-10-28", image: null, createdAt: "2026-10-28T08:15:00Z", resolved: false },
  { id: "notice-004", title: "Set of brass keys", status: "found", category: "Keys", description: "Three brass keys on a red fabric loop, found beside the community notice board.", location: "Cedar Community Hall", incidentDate: "2026-10-27", image: null, createdAt: "2026-10-27T16:10:00Z", resolved: true },
  { id: "notice-005", title: "Student ID card", status: "lost", category: "Documents", description: "Student ID in a clear sleeve. Please use the contact action to confirm the name.", location: "North Bus Stop", incidentDate: "2026-10-26", image: null, createdAt: "2026-10-26T11:40:00Z", resolved: false },
  { id: "notice-006", title: "Green water bottle", status: "found", category: "Other", description: "Matte green insulated bottle with a black lid, found after the morning market.", location: "Maple Street Market", incidentDate: "2026-10-25", image: null, createdAt: "2026-10-25T09:05:00Z", resolved: false }
];

let notices = loadNotices();
let activeRoute = getRoute();
let filterState = { query: "", category: "", location: "", sort: "recent" };

function normalizeNotice(notice) {
  return {
    id: String(notice.id || `notice-${Date.now()}`),
    title: String(notice.title || "Untitled notice").trim(),
    status: notice.status === "found" ? "found" : "lost",
    category: categories.includes(notice.category) ? notice.category : "Other",
    description: String(notice.description || "No description provided.").trim(),
    location: String(notice.location || "Location not provided").trim(),
    incidentDate: /^\d{4}-\d{2}-\d{2}$/.test(String(notice.incidentDate)) ? String(notice.incidentDate) : new Date().toISOString().slice(0, 10),
    contactPhone: typeof notice.contactPhone === "string" ? notice.contactPhone.trim() : "",
    image: typeof notice.image === "string" && notice.image.startsWith("data:image/") ? notice.image : null,
    createdAt: notice.createdAt || new Date().toISOString(),
    resolved: notice.resolved === true
  };
}

async function loadApiNotices() {
  try {
    const response = await fetch(API_URL, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Notice loading failed with ${response.status}`);
    const remoteNotices = await response.json();
    notices = remoteNotices.map(normalizeNotice);
    saveNotices();
    render();
  } catch (error) {
    showToast("The local backend is unavailable. Showing browser-saved notices.", true);
  }
}

function loadNotices() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored.map(normalizeNotice) : seedNotices.map(normalizeNotice);
  } catch (error) {
    return seedNotices.map(normalizeNotice);
  }
}

function saveNotices() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notices)); }
  catch (error) { showToast("Your browser could not save this notice.", true); }
}

function getRoute() {
  const path = (window.location.hash ? window.location.hash.slice(1) : window.location.pathname).replace(/\/+$/, "") || "/";
  return path.startsWith("/notices/") ? path : ["/", "/lost", "/found"].includes(path) ? path : "/";
}

function navigate(path) {
  window.location.hash = path;
  activeRoute = getRoute();
  document.querySelector("#dialog-root").innerHTML = "";
  document.querySelector(".main-nav")?.classList.remove("open");
  document.querySelector(".menu-button")?.setAttribute("aria-expanded", "false");
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatDate(value) {
  const parsedDate = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsedDate.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(parsedDate);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character]);
}

function phoneHref(value) {
  return `tel:${String(value).replace(/[^\d+]/g, "")}`;
}

function iconFor(category) {
  return ({ "Personal Accessories": "◈", Electronics: "◉", Documents: "▤", Keys: "⌘", Clothing: "◇", Other: "✦" })[category] || "✦";
}

function noticeCard(notice) {
  const image = notice.image ? `<img src="${escapeHTML(notice.image)}" alt="${escapeHTML(notice.title)}">` : `<span aria-hidden="true">${iconFor(notice.category)}</span>`;
  return `<article class="notice-card">
    <div class="notice-pin" aria-hidden="true"></div><div class="notice-visual ${notice.status}">${image}<span class="status-badge ${notice.status}">${notice.status === "lost" ? "Lost" : "Found"}</span>${notice.resolved ? '<span class="resolved-stamp">Resolved</span>' : ""}</div>
    <div class="notice-body">
      <h3>${escapeHTML(notice.title)}</h3>
      <div class="notice-meta"><span><b>Location</b>${escapeHTML(notice.location)}</span><span><b>Date</b>${formatDate(notice.incidentDate)}</span><span><b>Category</b>${escapeHTML(notice.category)}</span></div>
      <p class="notice-description">${escapeHTML(notice.description)}</p>
      <div class="notice-footer"><button class="quick-view-button" type="button" data-quick-view="${escapeHTML(notice.id)}">Quick view</button><a class="details-link" href="#/notices/${encodeURIComponent(notice.id)}" data-route="/notices/${encodeURIComponent(notice.id)}">View full notice →</a></div>
    </div>
  </article>`;
}

function filterNotices(source) {
  const query = filterState.query.toLowerCase();
  return source.filter((notice) => {
    const text = `${notice.title} ${notice.description} ${notice.location} ${notice.category}`.toLowerCase();
    return (!query || text.includes(query)) && (!filterState.category || notice.category === filterState.category) && (!filterState.location || notice.location === filterState.location);
  }).sort((a, b) => filterState.sort === "oldest" ? new Date(a.incidentDate) - new Date(b.incidentDate) : new Date(b.incidentDate) - new Date(a.incidentDate));
}

function filterControls() {
  const locations = [...new Set(notices.map((notice) => notice.location))].sort();
  return `<div class="filters" aria-label="Notice filters">
    <div class="field search-field"><label for="notice-search">Search notices</label><span class="search-icon" aria-hidden="true">⌕</span><input id="notice-search" data-filter="query" value="${escapeHTML(filterState.query)}" placeholder="Search by item, place, or keyword"></div>
    <div class="field"><label for="category-filter">Category</label><select id="category-filter" data-filter="category"><option value="">All categories</option>${categories.map((category) => `<option ${filterState.category === category ? "selected" : ""}>${category}</option>`).join("")}</select></div>
    <div class="field"><label for="location-filter">Location</label><select id="location-filter" data-filter="location"><option value="">All locations</option>${locations.map((location) => `<option ${filterState.location === location ? "selected" : ""}>${escapeHTML(location)}</option>`).join("")}</select></div>
    <div class="field"><label for="sort-filter">Sort by</label><select id="sort-filter" data-filter="sort"><option value="recent" ${filterState.sort === "recent" ? "selected" : ""}>Most recent</option><option value="oldest" ${filterState.sort === "oldest" ? "selected" : ""}>Oldest first</option></select></div>
  </div>`;
}

function noticeGrid(source) {
  const items = filterNotices(source);
  return items.length ? `<div class="notice-grid">${items.map(noticeCard).join("")}</div>` : `<div class="empty-state"><h3>No notices match your search</h3><p>Try a different keyword or clear one of the filters.</p><button class="button button-secondary" data-clear-filters>Clear filters</button></div>`;
}

function renderDashboard() {
  const lost = notices.filter((notice) => notice.status === "lost");
  const found = notices.filter((notice) => notice.status === "found");
  return `<section class="hero hero-cover"><div class="hero-cover-image" role="img" aria-label="Everyday belongings arranged on a wooden table"></div><div class="container hero-cover-content">
    <div class="hero-row"><div><p class="eyebrow">Together, things find their way home</p><h1>Lost something?<br><em>Found something?</em></h1><p class="hero-copy">FetchBack connects people with the belongings that matter. Search nearby notices or share one of your own.</p></div><div class="hero-actions"><button class="button button-primary" data-open-report="lost">I lost something</button><button class="button button-secondary" data-open-report="found">I found something</button></div></div>
    <div class="stats"><div class="stat-card"><span class="stat-label">Active notices</span><strong class="stat-value">${notices.filter((notice) => !notice.resolved).length}</strong></div><div class="stat-card"><span class="stat-label">Items reported lost</span><strong class="stat-value">${lost.length}</strong></div><div class="stat-card"><span class="stat-label">Items found</span><strong class="stat-value">${found.length}</strong></div></div>
  </div></section><section class="notice-board"><div class="container"><div class="section-heading"><div><h2>Notice dashboard</h2><p>Keep an eye out for something familiar.</p></div></div>${filterControls()}${noticeGrid(notices)}</div></section>`;
}

function renderForum(status) {
  const isLost = status === "lost";
  const items = notices.filter((notice) => notice.status === status);
  return `<div class="forum-page ${status}"><section class="page-heading forum-heading ${status}"><div class="forum-cover-image" role="img" aria-label="Everyday belongings arranged on a wooden table"></div><div class="container forum-heading-content"><p class="eyebrow">${isLost ? "Looking for something?" : "Found something useful?"}</p><div class="hero-row"><div><h1>${isLost ? "Lost item forum" : "Found item forum"}</h1><p class="hero-copy">${isLost ? "A place for owners to publish notices about belongings they have lost and ask the community for help." : "A place for people to publish notices about belongings they have found and help return them to their owners."}</p></div><button class="button button-primary" data-open-report="${status}">+ Publish ${isLost ? "lost" : "found"} notice</button></div></div></section><section class="notice-board"><div class="container"><div class="section-heading"><div><h2>${items.length} ${isLost ? "lost" : "found"} ${items.length === 1 ? "notice" : "notices"}</h2><p>Use filters to narrow down the list.</p></div></div>${filterControls()}${noticeGrid(items)}</div></section></div>`;
}

function renderDetail(id) {
  const notice = notices.find((item) => item.id === decodeURIComponent(id));
  if (!notice) return `<section class="detail-page container"><a class="back-link" href="#/" data-route="/">← Back to dashboard</a><div class="empty-state"><h3>Notice not found</h3><p>This notice may have been removed or the link is incorrect.</p><a class="button button-primary" href="#/" data-route="/">Return home</a></div></section>`;
  const image = notice.image ? `<img src="${escapeHTML(notice.image)}" alt="${escapeHTML(notice.title)}">` : `<span aria-hidden="true">${iconFor(notice.category)}</span>`;
  const forumRoute = notice.status === "lost" ? "/lost" : "/found";
  const contactAction = notice.contactPhone
    ? `<a class="button button-primary" href="${phoneHref(notice.contactPhone)}">Call poster</a>`
    : `<span class="contact-unavailable">The poster did not provide a phone number.</span>`;
  return `<section class="detail-page container"><a class="back-link" href="#${forumRoute}" data-route="${forumRoute}">← Back to ${notice.status} items</a><div class="detail-layout detail-card"><div class="detail-image ${notice.status}">${image}</div><div class="detail-content"><span class="status-badge ${notice.resolved ? "resolved" : notice.status}" style="position:static">${notice.resolved ? "Resolved" : notice.status}</span><h1>${escapeHTML(notice.title)}</h1><p>${escapeHTML(notice.description)}</p><div class="detail-info"><div class="info-item"><small>Category</small><strong>${escapeHTML(notice.category)}</strong></div><div class="info-item"><small>Last seen / found</small><strong>${escapeHTML(notice.location)}</strong></div><div class="info-item"><small>Date</small><strong>${formatDate(notice.incidentDate)}</strong></div><div class="info-item"><small>Notice type</small><strong>${notice.status === "lost" ? "Lost item" : "Found item"}</strong></div></div><div class="detail-actions">${contactAction}<a class="button button-secondary" href="#${forumRoute}" data-route="${forumRoute}">Browse more notices</a></div></div></div></section>`;
}

function render() {
  document.querySelectorAll("[data-nav]").forEach((link) => link.classList.toggle("active", link.dataset.nav === (activeRoute === "/" ? "dashboard" : activeRoute.slice(1))));
  const main = document.querySelector("#main-content");
  main.innerHTML = activeRoute.startsWith("/notices/") ? renderDetail(activeRoute.split("/").pop()) : activeRoute === "/" ? renderDashboard() : renderForum(activeRoute.slice(1));
  bindPageEvents();
}

function reportModal(status) {
  const label = status === "lost" ? "lost" : "found";
  document.querySelector("#dialog-root").innerHTML = `<div class="modal-backdrop" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-header"><div><h2 id="modal-title">Publish a ${label} notice</h2></div><button class="close-button" type="button" data-close-modal aria-label="Close dialog">×</button></div><form class="modal-form" id="notice-form"><div class="field"><label for="title">Item name <span aria-hidden="true">*</span></label><input id="title" name="title" required maxlength="80" placeholder="e.g. Black leather wallet"></div><div class="form-row"><div class="field"><label for="category">Category <span aria-hidden="true">*</span></label><select id="category" name="category" required><option value="">Choose category</option>${categories.map((category) => `<option>${category}</option>`).join("")}</select></div><div class="field"><label for="incidentDate">Date <span aria-hidden="true">*</span></label><input id="incidentDate" type="date" name="incidentDate" max="${new Date().toISOString().slice(0, 10)}" required></div></div><div class="field"><label for="location">Location <span aria-hidden="true">*</span></label><input id="location" name="location" required maxlength="100" placeholder="e.g. University Library"></div><div class="field"><label for="contactPhone">Mobile phone number <span aria-hidden="true">*</span></label><input id="contactPhone" name="contactPhone" type="tel" required minlength="10" maxlength="10" pattern="07[0-9]{8}" inputmode="numeric" autocomplete="tel" placeholder="0712345678"></div><div class="field"><label for="description">Description <span aria-hidden="true">*</span></label><textarea id="description" name="description" required maxlength="500" placeholder="Describe color, brand, or other identifying details"></textarea></div><div class="field"><label for="image">Photo (optional)</label><input id="image" type="file" name="image" accept="image/jpeg,image/png,image/webp"><span class="file-note">JPG, PNG, or WebP up to 2 MB. Photos stay in this browser.</span></div><p class="error-text" id="form-error" hidden></p><div class="form-actions"><button class="button button-secondary" type="button" data-close-modal>Cancel</button><button class="button button-primary" type="submit">Publish notice</button></div></form></section></div>`;
  document.querySelector("#title").focus();
  document.querySelector("#notice-form").addEventListener("submit", (event) => submitNotice(event, status));
}

function quickViewModal(id) {
  const notice = notices.find((item) => item.id === id);
  if (!notice) {
    showToast("This notice is no longer available.", true);
    return;
  }
  const image = notice.image ? `<img src="${escapeHTML(notice.image)}" alt="${escapeHTML(notice.title)}">` : `<span aria-hidden="true">${iconFor(notice.category)}</span>`;
  const forumRoute = notice.status === "lost" ? "/lost" : "/found";
  document.querySelector("#dialog-root").innerHTML = `<div class="modal-backdrop" role="presentation"><section class="modal quick-view-modal" role="dialog" aria-modal="true" aria-labelledby="quick-view-title"><div class="modal-header"><div><p class="eyebrow">Quick view</p><h2 id="quick-view-title">${escapeHTML(notice.title)}</h2></div><button class="close-button" type="button" data-close-modal aria-label="Close quick view">×</button></div><div class="quick-view-content"><div class="quick-view-image ${notice.status}">${image}</div><span class="status-badge ${notice.resolved ? "resolved" : notice.status}" style="position:static; align-self:flex-start">${notice.resolved ? "Resolved" : notice.status}</span><p>${escapeHTML(notice.description)}</p><div class="detail-info"><div class="info-item"><small>Category</small><strong>${escapeHTML(notice.category)}</strong></div><div class="info-item"><small>Location</small><strong>${escapeHTML(notice.location)}</strong></div><div class="info-item"><small>Date</small><strong>${formatDate(notice.incidentDate)}</strong></div></div><div class="form-actions"><button class="button button-secondary" type="button" data-close-modal>Close</button><a class="button button-primary" href="#/notices/${encodeURIComponent(notice.id)}" data-route="/notices/${encodeURIComponent(notice.id)}">Open full details</a></div></div></section></div>`;
  document.querySelector("[data-close-modal]").focus();
}

function submitNotice(event, status) {
  event.preventDefault();
  const form = event.target;
  const error = document.querySelector("#form-error");
  const file = form.image.files[0];
  if (file && (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024)) { error.textContent = "Please choose an image under 2 MB."; error.hidden = false; return; }
  const data = Object.fromEntries(new FormData(form).entries());
  const create = async (image) => {
    const notice = { title: data.title.trim(), status, category: data.category, description: data.description.trim(), location: data.location.trim(), incidentDate: data.incidentDate, contactPhone: data.contactPhone.trim(), image };
    try {
      const response = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(notice) });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.detail || `Notice save failed with ${response.status}`);
      }
      await response.json();
      document.querySelector("#dialog-root").innerHTML = "";
      filterState = { query: "", category: "", location: "", sort: "recent" };
      render();
      showToast("Your notice was submitted for admin review.");
    } catch (error) {
      showToast(`Could not save notice: ${error.message}`, true);
    }
  };
  if (file) { const reader = new FileReader(); reader.onload = () => create(reader.result); reader.onerror = () => { error.textContent = "The photo could not be read. Please try again."; error.hidden = false; }; reader.readAsDataURL(file); } else create(null);
}

function showToast(message, isError = false) {
  const toast = document.createElement("div"); toast.className = `toast${isError ? " error" : ""}`; toast.textContent = message; document.querySelector("#toast-root").append(toast); setTimeout(() => toast.remove(), 4000);
}

function bindPageEvents() {
  document.querySelectorAll("[data-open-report]").forEach((button) => button.addEventListener("click", () => reportModal(button.dataset.openReport)));
  document.querySelectorAll("[data-quick-view]").forEach((button) => button.addEventListener("click", () => quickViewModal(button.dataset.quickView)));
  document.querySelectorAll("[data-filter]").forEach((control) => control.addEventListener("input", () => {
    filterState[control.dataset.filter] = control.value;
    const currentScroll = window.scrollY;
    const controlId = control.id;
    const selectionStart = control.selectionStart;
    render();
    const refreshedControl = document.querySelector(`#${controlId}`);
    if (refreshedControl) {
      refreshedControl.focus();
      if (selectionStart !== null) refreshedControl.setSelectionRange(selectionStart, selectionStart);
    }
    window.scrollTo(0, currentScroll);
  }));
  document.querySelector("[data-clear-filters]")?.addEventListener("click", () => { filterState = { query: "", category: "", location: "", sort: "recent" }; render(); });
}

document.addEventListener("click", (event) => {
  const routeLink = event.target.closest("[data-route]");
  if (routeLink) {
    event.preventDefault();
    navigate(routeLink.dataset.route);
    return;
  }
  if (event.target.closest("[data-close-modal]") || event.target.classList.contains("modal-backdrop")) document.querySelector("#dialog-root").innerHTML = "";
});
document.querySelector(".menu-button").addEventListener("click", (event) => {
  const nav = document.querySelector(".main-nav"); const open = nav.classList.toggle("open"); event.currentTarget.setAttribute("aria-expanded", String(open));
});
window.addEventListener("hashchange", () => { activeRoute = getRoute(); render(); });
window.addEventListener("popstate", () => { activeRoute = getRoute(); render(); });
render();
loadApiNotices();