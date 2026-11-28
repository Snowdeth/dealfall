// The board itself: it holds the search text, the three filters and the sort, draws the chips from the
// deals, and paints the grid or one deal from the hash route. The deals are in deals.js and the markup is
// in deals-view.js, so this file is only state and wiring.
//
//   #/            the whole board, with search, filters and sort
//   #/deal/<id>   one deal, with its verdict, evidence and where the price was read
//
// window.__shotReady goes false while a view renders and true when it is on screen, so a screenshot
// script knows when to capture.

import { deals } from "./deals.js";
import { card, checkedShort, cutPercent, notFound, sheet } from "./deals-view.js";

const BANDS = [
  { value: "any", label: "Any discount", keep: () => true },
  { value: "deep", label: "50% and up", keep: (p) => p >= 50 },
  { value: "mid", label: "30–49%", keep: (p) => p >= 30 && p < 50 },
  { value: "thin", label: "Under 30%", keep: (p) => p < 30 },
];

const state = { q: "", category: "all", store: "all", band: "any", sort: "cut" };

const grid = document.getElementById("grid");
const board = document.querySelector(".board");
const countLine = document.getElementById("count");
const empty = document.getElementById("empty");
const search = document.getElementById("q");
const clearButton = document.getElementById("clear");
const sortSelect = document.getElementById("sort");

// ---------- the chips, drawn once from the data ----------

function countBy(field) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal[field], (counts.get(deal[field]) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function chip(group, value, label, total) {
  const pressed = state[group] === value;
  return `<button type="button" class="chip" data-group="${group}" data-value="${value}" aria-pressed="${pressed}">${label} <span class="chip-count">${total}</span></button>`;
}

function drawChips() {
  document.getElementById("bands").innerHTML =
    `<span class="chipset-label">Discount</span>` +
    BANDS.map((band) => {
      const total = deals.filter((deal) => band.keep(cutPercent(deal))).length;
      return chip("band", band.value, band.label, total);
    }).join("");

  const categories = countBy("category");
  document.getElementById("cats").innerHTML =
    `<span class="chipset-label">Category</span>` +
    chip("category", "all", "All", deals.length) +
    categories.map(([name, total]) => chip("category", name, name, total)).join("");

  const stores = countBy("store");
  document.getElementById("stores").innerHTML =
    `<span class="chipset-label">Store</span>` +
    chip("store", "all", "All", deals.length) +
    stores.map(([name, total]) => chip("store", name, name, total)).join("");
}

function refreshChipStates() {
  for (const button of document.querySelectorAll(".chip")) {
    button.setAttribute("aria-pressed", String(state[button.dataset.group] === button.dataset.value));
  }
}

// ---------- choosing what shows ----------

const bandFor = (value) => BANDS.find((band) => band.value === value) ?? BANDS[0];

function matching() {
  const q = state.q.trim().toLowerCase();
  const band = bandFor(state.band);
  const shown = deals.filter((deal) => {
    if (state.category !== "all" && deal.category !== state.category) return false;
    if (state.store !== "all" && deal.store !== state.store) return false;
    if (!band.keep(cutPercent(deal))) return false;
    if (!q) return true;
    return `${deal.product} ${deal.store} ${deal.category} ${deal.evidence}`.toLowerCase().includes(q);
  });

  return shown.sort((a, b) => {
    if (state.sort === "new") return Date.parse(b.checkedAt) - Date.parse(a.checkedAt);
    if (state.sort === "price") return a.sale - b.sale;
    return cutPercent(b) - cutPercent(a) || a.sale - b.sale;
  });
}

function countText(shown) {
  const stamps = deals.map((deal) => deal.checkedAt).sort();
  const from = checkedShort(stamps[0]);
  const to = checkedShort(stamps[stamps.length - 1]);
  const stores = new Set(shown.map((deal) => deal.store)).size;
  const filters = [
    state.category !== "all" ? state.category : null,
    state.store !== "all" ? state.store : null,
    state.band !== "any" ? bandFor(state.band).label : null,
  ].filter(Boolean);

  const head =
    shown.length === deals.length
      ? `<strong>${deals.length}</strong> deals`
      : `<strong>${shown.length}</strong> of ${deals.length} deals`;
  const tail = filters.length ? ` &middot; filtered by <em>${filters.join(" · ")}</em>` : "";
  return `${head} &middot; ${stores} ${stores === 1 ? "store" : "stores"} &middot; prices read ${from} to ${to}${tail}`;
}

// ---------- painting ----------

function paintBoard() {
  const shown = matching();
  grid.className = "grid";
  grid.innerHTML = shown.map(card).join("");
  empty.hidden = shown.length > 0;
  countLine.innerHTML = countText(shown);
  clearButton.hidden = state.q === "";
  refreshChipStates();
}

function showDeal(id) {
  const deal = deals.find((candidate) => candidate.id === id);
  grid.className = "grid detail";
  empty.hidden = true;
  countLine.innerHTML = deal ? `One deal &middot; checked ${checkedShort(deal.checkedAt)}` : "Nothing at this address";
  document.title = deal ? `${deal.product} at ${deal.store} — DEALFALL` : "Not found — DEALFALL";
  grid.innerHTML = deal ? sheet(deal) : notFound(id);
}

// ---------- routing and input ----------

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  const onDeal = Boolean(match);
  board.hidden = onDeal;
  if (onDeal) {
    showDeal(decodeURIComponent(match[1]));
  } else {
    document.title = "DEALFALL — Black Friday prices, read and checked";
    paintBoard();
    window.scrollTo(0, 0);
  }
  window.__shotReady = true;
}

function onChipClick(event) {
  const button = event.target.closest(".chip");
  if (!button) return;
  const { group, value } = button.dataset;
  state[group] = state[group] === value && group !== "band" ? "all" : value;
  paintBoard();
}

search.addEventListener("input", () => {
  state.q = search.value;
  paintBoard();
});

clearButton.addEventListener("click", () => {
  search.value = "";
  state.q = "";
  paintBoard();
  search.focus();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  paintBoard();
});

document.getElementById("reset").addEventListener("click", () => {
  Object.assign(state, { q: "", category: "all", store: "all", band: "any" });
  search.value = "";
  paintBoard();
});

for (const group of ["bands", "cats", "stores"]) {
  document.getElementById(group).addEventListener("click", onChipClick);
}

window.addEventListener("hashchange", render);

drawChips();
render();
