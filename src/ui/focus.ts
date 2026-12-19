/**
 * A ref for whatever opens a new screen: it takes the focus once, when it appears.
 * A screen reader reads on from there, and Tab goes on from there instead of from the top of the page.
 * The element needs `tabIndex={-1}`.
 */
export const takeFocus = (node: HTMLElement | null): void => {
  node?.focus({ preventScroll: true });
};

/** A ref for a text field that is opened again: the cursor goes to the end of what is written there. */
export const takeCursor = (node: HTMLInputElement | HTMLTextAreaElement | null): void => {
  if (!node) return;
  node.focus();
  node.setSelectionRange(node.value.length, node.value.length);
};
