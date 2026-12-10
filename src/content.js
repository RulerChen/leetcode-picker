// Applies the popup's settings on leetcode.com problem pages: show the contest rating, hide the difficulty.
const LEVELS = new Set(['Easy', 'Medium', 'Hard']);

let settings = {};
let ratings = {};
let difficulty = null;
const badge = document.createElement('span');
badge.style.cssText =
  'display:inline-flex;align-items:center;padding:4px 8px;border-radius:9999px;' +
  'background:rgb(128 128 128 / 0.15);font-size:12px;line-height:16px;white-space:nowrap;font-variant-numeric:tabular-nums';

// LeetCode's class names are generated, so the difficulty label is found by its text: the first element reading exactly Easy, Medium or Hard.
function findDifficulty() {
  if (!document.body) return null;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode()); ) {
    const text = node.data.trim();
    if (LEVELS.has(text) && node.parentElement.textContent.trim() === text) return node.parentElement;
  }
  return null;
}

// Runs on every DOM mutation, so it writes to the DOM only when something differs, which also keeps it from re-triggering itself.
function apply() {
  const slug = location.pathname.match(/^\/problems\/([^/]+)/)?.[1];
  const active = slug && (settings.showRating || settings.hideDifficulty);
  if (difficulty && (!active || !difficulty.isConnected)) {
    difficulty.style.removeProperty('display');
    difficulty = null;
  }
  if (active && !difficulty) difficulty = findDifficulty();
  if (difficulty) {
    if (settings.hideDifficulty) difficulty.style.setProperty('display', 'none', 'important');
    else difficulty.style.removeProperty('display');
  }

  const rating = difficulty && settings.showRating ? ratings[slug] : undefined;
  if (rating == null) {
    badge.remove();
    return;
  }
  const text = `Rating ${rating}`;
  if (badge.textContent !== text) badge.textContent = text;
  if (difficulty.nextSibling !== badge) difficulty.after(badge);
}

// Ratings come from the cache the popup keeps fresh (data.js getRatings, key 'ratings').
chrome.storage.local.get(['settings', 'ratings']).then((v) => {
  settings = v.settings ?? {};
  ratings = v.ratings?.data ?? {};
  apply();
});
chrome.storage.local.onChanged.addListener((changes) => {
  if (!changes.settings && !changes.ratings) return;
  if (changes.settings) settings = changes.settings.newValue ?? {};
  if (changes.ratings) ratings = changes.ratings.newValue?.data ?? {};
  apply();
});
new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
