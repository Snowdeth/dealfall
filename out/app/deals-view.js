// Everything that turns a deal object into text and markup: money, the discount worked out from the two
// prices, the check time, a badge for the verdict, one card, one full deal sheet, the not-found page.
// No state and no DOM reads here, so every function is pure and can be tested on its own.

const VERDICT = {
  "new-low": "New low",
  strong: "Strong price",
  routine: "Routine",
  inflated: "Inflated",
};

export const escape = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const money = (n) =>
  `$${Number(n).toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

// The discount is never stored: it is always these two numbers, divided.
export const cutPercent = (deal) => Math.round((1 - deal.sale / deal.usual) * 100);

const clock = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

const fullClock = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export const checkedShort = (iso) => `${clock.format(new Date(iso))} UTC`;
export const checkedLong = (iso) => `${fullClock.format(new Date(iso))} UTC`;
export const verdictLabel = (verdict) => VERDICT[verdict] ?? verdict;

export const badge = (deal) =>
  `<span class="badge" data-v="${escape(deal.verdict)}">${escape(verdictLabel(deal.verdict))}</span>`;

export const href = (deal) => `#/deal/${encodeURIComponent(deal.id)}`;

export function card(deal) {
  return `<article class="card">
  <div class="card-head">
    <span class="store">${escape(deal.store)}</span>
    ${badge(deal)}
  </div>
  <h3 class="product"><a href="${href(deal)}">${escape(deal.product)}</a></h3>
  <div class="prices">
    <span class="sale">${money(deal.sale)}</span>
    <span class="usual">${money(deal.usual)}</span>
    <span class="cut">${cutPercent(deal)}% off</span>
  </div>
  <p class="evidence">${escape(deal.evidence)}</p>
  <div class="card-foot">
    <span class="checked">Checked <b>${checkedShort(deal.checkedAt)}</b><span class="src">${escape(deal.source)}</span></span>
    <a class="visit" href="${escape(deal.url)}" target="_blank" rel="noopener nofollow">${escape(deal.store)} &nearr;</a>
  </div>
</article>`;
}

export function sheet(deal) {
  const saving = deal.usual - deal.sale;
  return `<div class="sheet">
  <a class="back" href="#/">&larr; All deals</a>
  ${badge(deal)}
  <h1 class="sheet-title">${escape(deal.product)}</h1>
  <p class="sheet-store">${escape(deal.store)} &middot; ${escape(deal.category)}</p>
  <div class="sheet-price">
    <span class="sale">${money(deal.sale)}</span>
    <span class="usual">${money(deal.usual)}</span>
    <span class="cut">${cutPercent(deal)}% off</span>
  </div>
  <p class="sheet-note">${escape(deal.evidence)}</p>
  <dl class="ledger">
    <dt>Verdict</dt><dd>${escape(verdictLabel(deal.verdict))}</dd>
    <dt>Saving</dt><dd>${money(saving)} under the usual ${money(deal.usual)}</dd>
    <dt>Checked</dt><dd>${checkedLong(deal.checkedAt)}</dd>
    <dt>Price read in</dt><dd>${escape(deal.source)}</dd>
    <dt>Store page</dt><dd><a class="visit" href="${escape(deal.url)}" target="_blank" rel="noopener nofollow">Open this deal at ${escape(deal.store)} &nearr;</a></dd>
  </dl>
</div>`;
}

export function notFound(id) {
  return `<div class="empty">
  <h2>No deal at this address</h2>
  <p>&ldquo;${escape(id)}&rdquo; is not on the board. It may have been read on a different day, or the link is mistyped.</p>
  <a class="reset" href="#/">Back to the board</a>
</div>`;
}
