// The on-screen keyboard must never sit over what is being typed into. Two ways, because phones differ:
// - index.html asks the browser to shrink the page when the keyboard opens (interactive-widget=resizes-content),
//   which Chrome and Firefox on Android do: whatever is pinned to the bottom rides up with it.
// - Safari on iPhone ignores that and lays the keyboard over the page. This measures how much of the bottom the
//   keyboard covers and leaves it in --keyboard, which the dock and the panels add to their bottom edge.

/** How much of the bottom of the page the keyboard covers, in px. 0 when the page itself was shrunk. */
export function keyboardInset(pageHeight: number, visible: { height: number; offsetTop: number; scale: number }): number {
  // Zoomed in with two fingers, the visible part is smaller for another reason.
  if (visible.scale > 1.01) return 0;
  const covered = Math.round(pageHeight - visible.height - visible.offsetTop);
  // A few px are the browser's own bars sliding, not a keyboard.
  return covered > 80 ? covered : 0;
}

export function watchKeyboard(): void {
  const visible = window.visualViewport;
  if (!visible) return;
  const update = () => document.documentElement.style.setProperty('--keyboard', `${keyboardInset(window.innerHeight, visible)}px`);
  visible.addEventListener('resize', update);
  visible.addEventListener('scroll', update);
  update();
}
