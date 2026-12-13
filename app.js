"use strict";

const list = $("#apps");
const search = $("#search");
const sort = $("#sort");
const count = $("#count");
const categoryBar = $("#categories");
const dialog = $("#details");

let apps = [];
let category = "All";
let openId = "";
const entered = new Set();

// Glides cards to their new places where the browser supports view transitions.
function animateChange(update) {
  if (document.startViewTransition && !calm.matches) document.startViewTransition(update);
  else update();
}

function card(app) {
  const node = el("article", "card");
  const top = el("div", "cardtop");
  const icon = el("div", "icon");
  fillIcon(icon, app);
  const info = el("div");
  info.append(el("h3", "", app.name), el("p", "meta", metaLine(app)));
  top.append(icon, info);

  const actions = el("div", "actions");
  let more;
  if (hasPage(app)) {
    more = el("a", "btn ghost", "Details");
    more.href = pageUrl(app);
  } else {
    more = el("button", "btn ghost", "Details");
    more.type = "button";
    more.addEventListener("click", () => { openDetails(app); writeState(); });
  }
  more.setAttribute("aria-label", "Details for " + app.name);

  const link = el("a", "btn", app.button);
  link.href = app.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", app.button + ": " + app.name + ", from " + app.host);
  actions.append(more, link);
  if (hasPage(app)) icon.style.viewTransitionName = "icon-" + app.id;

  node.append(top, el("p", "desc", app.description), el("div", "host", "From " + app.host), actions);
  return node;
}

function entrance(app, index) {
  const node = card(app);
  node.style.viewTransitionName = "app-" + app.id;
  if (!entered.has(app.id)) {
    entered.add(app.id);
    node.style.setProperty("--i", Math.min(index, 8));
    node.classList.add("enter");
    node.addEventListener("animationend", () => node.classList.remove("enter"), { once: true });
  }
  return node;
}

function emptyState(message) {
  list.replaceChildren(el("p", "empty", message));
}

function render() {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = apps.filter(app => {
    if (category !== "All" && app.category !== category) return false;
    const haystack = [app.name, app.version, app.description, app.full, app.category, app.host]
      .join(" ").toLowerCase();
    return words.every(word => haystack.includes(word));
  });

  if (sort.value === "name") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort.value === "updated") shown.sort((a, b) => b.updated.localeCompare(a.updated));

  count.textContent = shown.length + (shown.length === 1 ? " app" : " apps");
  if (shown.length) list.replaceChildren(...shown.map(entrance));
  else emptyState(apps.length ? "No matching apps. Try another search." : "No apps added yet.");
}

function renderCategories() {
  const names = ["All", ...new Set(apps.map(app => app.category))];
  categoryBar.replaceChildren(...names.map(name => {
    const total = name === "All" ? apps.length : apps.filter(a => a.category === name).length;
    const button = el("button", "side-btn chip");
    button.append(el("span", "", name), el("span", "total", String(total)));
    button.type = "button";
    button.setAttribute("aria-pressed", String(name === category));
    button.addEventListener("click", () => {
      category = name;
      for (const other of categoryBar.children) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      animateChange(render);
      writeState();
    });
    return button;
  }));
}

function openDetails(app) {
  openId = app.id;
  fillIcon($("#d-icon"), app);
  $("#d-name").textContent = app.name;
  $("#d-meta").textContent = metaLine(app);
  $("#d-text").textContent = app.full || app.description || "No description yet.";
  $("#d-download").href = app.url;
  $("#d-download").textContent = app.button;
  $("#d-share").textContent = "Copy link";

  const facts = [
    ["Source", app.host],
    ["Updated", app.updated],
    ["Android", app.android],
    ["SHA-256", app.sha256]
  ].filter(([, value]) => value);

  $("#d-facts").replaceChildren(...facts.flatMap(([label, value]) => {
    const data = el("dd");
    data.append(label === "SHA-256" ? el("code", "", value) : value);
    return [el("dt", "", label), data];
  }));

  if (!dialog.open) dialog.showModal();
}

function writeState() {
  const params = new URLSearchParams();
  if (search.value.trim()) params.set("q", search.value.trim());
  if (category !== "All") params.set("category", category);
  if (sort.value !== "featured") params.set("sort", sort.value);
  if (openId) params.set("app", openId);
  const query = params.toString();
  history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
}

function readState() {
  const params = new URLSearchParams(location.search);
  search.value = params.get("q") || "";
  const wanted = params.get("category");
  category = apps.some(app => app.category === wanted) ? wanted : "All";
  const order = params.get("sort");
  sort.value = ["name", "updated"].includes(order) ? order : "featured";
  return apps.find(app => app.id === params.get("app"));
}

async function load() {
  try {
    apps = await fetchApps();
  } catch (error) {
    console.error("apks.json:", error);
    count.textContent = "Unavailable";
    emptyState("Could not load the app list. Refresh the page to try again.");
    return;
  }

  // "Recently updated" is meaningless until at least one entry has a date.
  sort.querySelector('[value="updated"]').disabled = !apps.some(app => app.updated);
  const linked = readState();
  renderCategories();
  render();
  if (linked && hasPage(linked)) location.replace(pageUrl(linked));
  else if (linked) openDetails(linked);
}

search.addEventListener("input", () => { render(); writeState(); });
sort.addEventListener("change", () => { animateChange(render); writeState(); });
$("#d-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener("close", () => { openId = ""; writeState(); });

$("#d-share").addEventListener("click", async () => {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("app", openId);
  try {
    await navigator.clipboard.writeText(url.href);
    $("#d-share").textContent = "Link copied";
  } catch {
    prompt("Copy this link:", url.href);
  }
});

document.addEventListener("keydown", event => {
  if (event.key !== "/" || dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
  if (document.activeElement.matches("input, textarea, select")) return;
  event.preventDefault();
  search.focus();
});

$("#year").textContent = new Date().getFullYear();
load();
