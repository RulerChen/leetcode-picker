// Applies the popup's settings on leetcode.com: blank out difficulty labels until clicked, show contest ratings in their place.
const LEVELS = new Set(['Easy', 'Medium', 'Hard', 'Med.']);
const LINK = 'a[href*="/problems/"]';
// Difficulty is hidden only on the problem set, problem, study plan and problem list pages.
const HIDE_PAGES = /^\/(problemset|problems|studyplan|problem-list)(\/|$)/;
// Values are written the way getPropertyValue returns them, so unchanged styles are not rewritten.
// A fixed content width keeps the label's height and padding but does not hint at the difficulty's length.
const BLANKED = {
  display: 'inline-block',
  'box-sizing': 'content-box',
  width: '3em',
  overflow: 'hidden',
  'white-space': 'nowrap',
  color: 'transparent',
  'background-color': 'rgba(128, 128, 128, 0.3)',
  'border-radius': '9999px',
  cursor: 'pointer',
  'user-select': 'none',
};
const CLICKABLE = { cursor: 'pointer' };
const HIDDEN = { display: 'none' };

let settings = {};
let ratings = {};
let revealed = new Set();
let lastPath = null;
// Inline styles this script put on LeetCode's labels, one style object per label.
let styled = new Map();
// Elements a click toggles, mapped to their problem: blanked labels reveal it, revealed labels and badges blank it again.
let toggles = new Map();
// Rating badges shown in place of labels, keyed by label.
let badges = new Map();

const slugOf = (path) => path.match(/^\/problems\/([^/]+)/)?.[1];

// LeetCode's class names are generated, so labels are found by their text.
function findLabels() {
  const found = [];
  if (!document.body) return found;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode()); ) {
    if (node.length > 16) continue;
    const text = node.data.trim();
    if (LEVELS.has(text) && node.parentElement.textContent.trim() === text) found.push(node.parentElement);
  }
  return found;
}

// The label's row is its nearest ancestor holding any link; it names a problem only if every link there goes to that one problem.
function problemOf(labels, i) {
  const el = labels[i];
  // A label inside any other link, such as a /project/ card, belongs to that link's target.
  const link = el.closest('a[href]');
  if (link) return link.matches(LINK) ? (slugOf(link.pathname) ?? null) : null;
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    const links = a.querySelectorAll('a[href]');
    if (!links.length) continue;
    // An ancestor holding another label is a stats block or list; labels are in document order, so neighbors suffice.
    if (a.contains(labels[i - 1]) || a.contains(labels[i + 1])) return null;
    const slugs = new Set([...links].map((l) => (l.matches(LINK) ? slugOf(l.pathname) : null)));
    return slugs.size === 1 ? ([...slugs][0] ?? null) : null;
  }
  return null;
}

// Capture on document runs before React and link navigation, since problem rows are links.
document.addEventListener(
  'click',
  (e) => {
    for (let el = e.target; el instanceof Element; el = el.parentElement) {
      const key = toggles.get(el);
      if (key === undefined) continue;
      e.preventDefault();
      e.stopPropagation();
      if (!revealed.delete(key)) revealed.add(key);
      apply();
      return;
    }
  },
  true,
);

// Each style's first property is checked as a sentinel, which also catches React rewriting the style attribute.
function restyle(next) {
  for (const [el, style] of styled) {
    if (next.get(el) === style) continue;
    for (const prop of Object.keys(style)) el.style.removeProperty(prop);
  }
  for (const [el, style] of next) {
    const [prop, value] = Object.entries(style)[0];
    if (el.style.getPropertyValue(prop) === value) continue;
    for (const [p, v] of Object.entries(style)) el.style.setProperty(p, v, 'important');
  }
  styled = next;
}

// Writes only what differs, so its own changes do not schedule it again.
function apply() {
  if (location.pathname !== lastPath) {
    lastPath = location.pathname;
    revealed.clear();
  }
  const { showRating } = settings;
  const hideDifficulty = settings.hideDifficulty && HIDE_PAGES.test(location.pathname);
  const slug = slugOf(location.pathname);
  const found = hideDifficulty || showRating ? findLabels() : [];
  const labels = found.map((el, i) => [el, problemOf(found, i)]);
  const own = slug ? labels.find(([, p]) => p === slug || p === null)?.[0] : undefined;

  // Keyed by problem slug, so a reveal survives React reusing the element for another row.
  const next = new Map();
  const nextToggles = new Map();
  const nextBadges = new Map();
  for (const [el, p] of labels) {
    const key = el === own ? slug : p;
    if (!key) continue;
    if (hideDifficulty && !revealed.has(key)) {
      next.set(el, BLANKED);
      nextToggles.set(el, key);
    } else if (showRating) {
      next.set(el, HIDDEN);
      const badge = badges.get(el) ?? document.createElement('span');
      nextBadges.set(el, badge);
      if (hideDifficulty) nextToggles.set(badge, key);
      syncBadge(badge, el, key, hideDifficulty);
    } else if (hideDifficulty) {
      next.set(el, CLICKABLE);
      nextToggles.set(el, key);
    }
  }
  for (const [el, badge] of badges) if (nextBadges.get(el) !== badge) badge.remove();
  badges = nextBadges;
  restyle(next);
  toggles = nextToggles;
}

// The label's classes keep its difficulty color.
function syncBadge(badge, label, key, clickable) {
  if (badge.className !== label.className) badge.className = label.className;
  const cursor = clickable ? 'pointer' : '';
  if (badge.style.cursor !== cursor) badge.style.cursor = cursor;
  if (!badge.title) badge.title = 'Contest rating';
  const text = String(ratings[key] ?? 'N/A');
  if (badge.textContent !== text) badge.textContent = text;
  if (label.nextSibling !== badge) label.after(badge);
}

// Ratings come from the cache the popup keeps fresh (data.js getRatings, key 'ratings').
chrome.storage.local.get(['settings', 'ratings']).then((v) => {
  settings = v.settings ?? {};
  ratings = v.ratings?.data ?? {};
  apply();
});
chrome.storage.local.onChanged.addListener((changes) => {
  if (!changes.settings && !changes.ratings) return;
  if (changes.settings) {
    settings = changes.settings.newValue ?? {};
    revealed.clear();
  }
  if (changes.ratings) ratings = changes.ratings.newValue?.data ?? {};
  apply();
});
// Page loads fire hundreds of mutation batches; one scan per frame, still before paint, is enough.
let queued = false;
const inEditor = (node) => (node.nodeType === 1 ? node : node.parentElement)?.closest('.monaco-editor');
function schedule(records) {
  // The code editor rewrites its DOM on load and on every keystroke, and never holds a difficulty label.
  if (queued || records.every((r) => inEditor(r.target))) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    apply();
  });
}
new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
