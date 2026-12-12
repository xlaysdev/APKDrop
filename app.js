"use strict";

const $ = selector => document.querySelector(selector);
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
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Glides cards to their new places where the browser supports view transitions.
function animateChange(update) {
  if (document.startViewTransition && !calm.matches) document.startViewTransition(update);
  else update();
}

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const text = value => (typeof value === "string" ? value.trim() : "");

const slug = value =>
  value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function httpUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value, document.baseURI);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch { return null; }
}

function formatSize(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return "";
  return bytes >= 1024 ** 3
    ? (bytes / 1024 ** 3).toFixed(2) + " GB"
    : (bytes / 1024 ** 2).toFixed(1) + " MB";
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : "";
}

function normalize(raw) {
  const used = new Set();
  const result = [];
  for (const item of raw) {
    const name = text(item?.name);
    const url = text(item?.url);
    if (!name || !/^https?:\/\//i.test(url) || !httpUrl(url)) continue;

    const base = slug(text(item.id) || name) || "app";
    let id = base;
    for (let n = 2; used.has(id); n++) id = base + "-" + n;
    used.add(id);

    const sha256 = text(item.sha256).toLowerCase();
    result.push({
      id,
      name,
      url,
      host: httpUrl(url).hostname,
      icon: httpUrl(text(item.icon_url))?.href || "",
      version: text(item.version),
      button: text(item.button) || "Download",
      description: text(item.description),
      full: text(item.full_description),
      category: text(item.category) || "Uncategorized",
      size: formatSize(item.size_bytes),
      updated: validDate(text(item.updated)),
      android: text(item.min_android),
      sha256: /^[0-9a-f]{64}$/.test(sha256) ? sha256 : ""
    });
  }
  return result;
}

function fillIcon(box, app) {
  const initial = app.name[0].toUpperCase();
  box.replaceChildren(initial);
  if (!app.icon) return;
  const image = el("img");
  image.alt = "";
  image.loading = "lazy";
  image.referrerPolicy = "no-referrer";
  image.onerror = () => box.replaceChildren(initial);
  image.src = app.icon;
  box.replaceChildren(image);
}

const metaLine = app =>
  [app.version && "v" + app.version, app.size, app.category].filter(Boolean).join(" · ");

function card(app) {
  const node = el("article", "card");
  const top = el("div", "cardtop");
  const icon = el("div", "icon");
  fillIcon(icon, app);
  const info = el("div");
  info.append(el("h3", "", app.name), el("p", "meta", metaLine(app)));
  top.append(icon, info);

  const actions = el("div", "actions");
  const more = el("button", "btn ghost", "Details");
  more.type = "button";
  more.setAttribute("aria-label", "Details for " + app.name);
  more.addEventListener("click", () => { openDetails(app); writeState(); });

  const link = el("a", "btn", app.button);
  link.href = app.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", app.button + ": " + app.name + ", from " + app.host);
  actions.append(more, link);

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
    const button = el("button", "chip", name + " " + total);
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
    const response = await fetch("./apks.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    const raw = Array.isArray(data) ? data : data.apps;
    apps = normalize(Array.isArray(raw) ? raw : []);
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
  if (linked) openDetails(linked);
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
