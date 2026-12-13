"use strict";

// Site root, so the same relative paths work from / and /app/.
const ROOT = new URL(".", document.currentScript.src);
const $ = selector => document.querySelector(selector);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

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
    const url = new URL(value, ROOT);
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

// Repack mirrors keep the in-page details window and get no page of their own.
const hasPage = app => !/(^|\.)apkvision\.org$/.test(app.host);
const pageUrl = app => new URL("app/?id=" + encodeURIComponent(app.id), ROOT).href;

async function fetchApps() {
  const response = await fetch(new URL("apks.json", ROOT), { cache: "no-cache" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const data = await response.json();
  const raw = Array.isArray(data) ? data : data.apps;
  return normalize(Array.isArray(raw) ? raw : []);
}
