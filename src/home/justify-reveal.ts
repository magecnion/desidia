/**
 * The first time a `[data-justify-reveal]` text scrolls into view, it eases from left-aligned to justified.
 * `text-align` can't be animated, so each word is wrapped in a span and slid (FLIP) from where it sits
 * left-aligned to where justification puts it. Line breaks are the same in both alignments, so words only
 * move sideways. Without JavaScript, or with reduced motion, the text is simply justified.
 */
const DURATION = 900;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

function wrapWords(element: HTMLElement): HTMLElement[] {
  const words: HTMLElement[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parts = node.data.split(/(\s+)/);
    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        fragment.append(part);
      } else {
        const word = document.createElement('span');
        word.className = 'justify-word';
        word.textContent = part;
        words.push(word);
        fragment.append(word);
      }
    }
    node.replaceWith(fragment);
  }
  return words;
}

function reveal(element: HTMLElement, words: HTMLElement[]) {
  const before = words.map((word) => word.getBoundingClientRect().left);
  element.classList.remove('is-justify-pending');
  words.forEach((word, index) => {
    const dx = before[index] - word.getBoundingClientRect().left;
    if (Math.abs(dx) < 0.5) return;
    word.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: DURATION, easing: EASING });
  });
}

export function initJustifyReveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const targets = new Map<Element, HTMLElement[]>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      reveal(entry.target as HTMLElement, targets.get(entry.target)!);
    }
  }, { threshold: 0.4 });
  for (const element of document.querySelectorAll<HTMLElement>('[data-justify-reveal]')) {
    targets.set(element, wrapWords(element));
    element.classList.add('is-justify-pending');
    observer.observe(element);
  }
}
