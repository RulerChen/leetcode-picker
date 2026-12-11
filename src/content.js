// Applies the popup's settings on leetcode.com: hide difficulty labels, show the contest rating in place of the problem page's label.
const LEVELS = new Set(['Easy', 'Medium', 'Hard', 'Med.']);
const LINK = 'a[href*="/problems/"]';
const NEUTRAL =
  'display:inline-flex;align-items:center;padding:4px 8px;border-radius:9999px;' +
  'background:rgb(128 128 128 / 0.15);font-size:12px;line-height:16px;white-space:nowrap';

let settings = {};
let ratings = {};
let hidden = new Set();
let revealed = null;
const badge = document.createElement('span');
// With hide difficulty on, clicking the rating shows or hides the difficulty color for this problem.
badge.addEventListener('click', () => {
  if (!settings.hideDifficulty) return;
  const slug = slugOf(location.pathname);
  revealed = revealed === slug ? null : slug;
  apply();
});

const slugOf = (path) => path.match(/^\/problems\/([^/]+)/)?.[1];

// LeetCode's class names are generated, so labels are found by their text.
function findLabels() {
  const found = [];
  if (!document.body) return found;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode()); ) {
    const text = node.data.trim();
    if (LEVELS.has(text) && node.parentElement.textContent.trim() === text) found.push(node.parentElement);
  }
  return found;
}

// The one problem linked from the label's nearest ancestor that links to any; null in filter menus and progress stats.
function problemOf(el) {
  const link = el.closest(LINK);
  if (link) return slugOf(link.pathname) ?? null;
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    const slugs = new Set([...a.querySelectorAll(LINK)].map((l) => slugOf(l.pathname)));
    if (slugs.size) return slugs.size === 1 ? ([...slugs][0] ?? null) : null;
  }
  return null;
}

// Runs on every DOM mutation, so it writes only what differs, which also keeps it from re-triggering itself.
function apply() {
  const slug = slugOf(location.pathname);
  if (revealed !== slug) revealed = null;
  const rate = Boolean(slug && settings.showRating);
  const labels = settings.hideDifficulty || rate ? findLabels().map((el) => [el, problemOf(el)]) : [];
  const own = slug ? labels.find(([, p]) => p === slug || p === null)?.[0] : undefined;

  const hide = new Set(settings.hideDifficulty ? labels.filter(([el, p]) => p || el === own).map(([el]) => el) : []);
  if (rate && own) hide.add(own);
  for (const el of hidden) if (!hide.has(el)) el.style.removeProperty('display');
  for (const el of hide) if (el.style.getPropertyValue('display') !== 'none') el.style.setProperty('display', 'none', 'important');
  hidden = hide;

  if (!rate || !own) {
    badge.remove();
    return;
  }
  // The label's classes keep its difficulty color; with hide difficulty on, the pill stays neutral until clicked.
  const clickable = Boolean(settings.hideDifficulty);
  const neutral = clickable && revealed !== slug;
  const look = `${clickable}|${neutral ? '' : own.className}`;
  if (badge.dataset.look !== look) {
    badge.dataset.look = look;
    badge.className = neutral ? '' : own.className;
    badge.style.cssText = [neutral && NEUTRAL, clickable && 'cursor:pointer'].filter(Boolean).join(';');
    badge.title = clickable ? `Contest rating. Click to ${neutral ? 'show' : 'hide'} the difficulty.` : 'Contest rating';
  }
  const text = String(ratings[slug] ?? 'N/A');
  if (badge.textContent !== text) badge.textContent = text;
  if (own.nextSibling !== badge) own.after(badge);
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
    revealed = null;
  }
  if (changes.ratings) ratings = changes.ratings.newValue?.data ?? {};
  apply();
});
new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
