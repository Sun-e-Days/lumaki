/* Keep the How they move buttons in A to Z order after Lumaki fills the list. */
(function () {
  const root = document.getElementById('moves');
  if (!root) return;

  const pinFirst = /^(surprise me|any|still)$/i;

  function label(btn) {
    return (btn.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function sortMoves() {
    const buttons = Array.from(root.querySelectorAll(':scope > button'));
    if (buttons.length < 2) return;
    const sorted = buttons.slice().sort((a, b) => {
      const at = label(a);
      const bt = label(b);
      const ap = pinFirst.test(at) ? 0 : 1;
      const bp = pinFirst.test(bt) ? 0 : 1;
      if (ap !== bp) return ap - bp;
      return at.localeCompare(bt, undefined, { sensitivity: 'base' });
    });
    if (sorted.every((btn, i) => btn === buttons[i])) return;
    sorted.forEach((btn) => root.appendChild(btn));
  }

  new MutationObserver(sortMoves).observe(root, { childList: true });
  sortMoves();
})();
