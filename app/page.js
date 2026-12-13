"use strict";

function related(app) {
  const node = el("a", "card mini");
  node.href = pageUrl(app);
  const icon = el("div", "icon");
  fillIcon(icon, app);
  icon.style.viewTransitionName = "icon-" + app.id;
  const info = el("div");
  info.append(el("h3", "", app.name), el("p", "meta", metaLine(app)));
  node.append(icon, info);
  return node;
}

function reveal(nodes) {
  if (calm.matches || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    }
  });
  for (const node of nodes) {
    node.classList.add("waiting");
    observer.observe(node);
  }
}

function show(app, apps) {
  document.title = app.name + " · APKDrop";
  fillIcon($("#icon"), app);
  $("#icon").style.viewTransitionName = "icon-" + app.id;
  $("#name").textContent = app.name;
  $("#lead").textContent = app.description;
  $("#about").textContent = app.full || app.description || "No description yet.";
  $("#download").href = app.url;
  $("#download").textContent = app.button;

  const pills = [app.category, app.version && "v" + app.version.replace(/^v/i, ""), app.size].filter(Boolean);
  $("#pills").replaceChildren(...pills.map(value => el("li", "", value)));

  const facts = [
    ["Source", app.host],
    ["Version", app.version],
    ["Size", app.size],
    ["Updated", app.updated],
    ["Android", app.android],
    ["SHA-256", app.sha256]
  ].filter(([, value]) => value);
  $("#facts").replaceChildren(...facts.flatMap(([label, value]) => {
    const data = el("dd");
    data.append(label === "SHA-256" ? el("code", "", value) : value);
    return [el("dt", "", label), data];
  }));

  const others = apps
    .filter(other => other.id !== app.id && hasPage(other))
    .sort((a, b) => (b.category === app.category) - (a.category === app.category))
    .slice(0, 3);
  $("#others").replaceChildren(...others.map(related));
  $("#related").hidden = !others.length;

  $("#categories").replaceChildren(...["All", ...new Set(apps.map(item => item.category))].map(name => {
    const total = name === "All" ? apps.length : apps.filter(item => item.category === name).length;
    const link = el("a", "side-btn");
    link.href = name === "All" ? ROOT.href : ROOT.href + "?category=" + encodeURIComponent(name);
    link.append(el("span", "", name), el("span", "total", String(total)));
    return link;
  }));

  $("#status").hidden = true;
  $("#app").hidden = false;
  reveal(document.querySelectorAll(".reveal"));
}

$("#share").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("#share").textContent = "Link copied";
  } catch {
    prompt("Copy this link:", location.href);
  }
});

fetchApps().then(apps => {
  const id = new URLSearchParams(location.search).get("id");
  const app = apps.find(item => item.id === id && hasPage(item));
  if (app) show(app, apps);
  else $("#status").textContent = "That app page doesn’t exist. Go back to all apps.";
}).catch(error => {
  console.error("apks.json:", error);
  $("#status").textContent = "Could not load the app list. Refresh the page to try again.";
});
