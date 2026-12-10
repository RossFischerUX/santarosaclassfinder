// Whether a focus event came from the keyboard (Tab, arrow keys), not a mouse click or tap.
// Browsers decide :focus-visible the same way they decide to draw the focus ring.
export function keyboardFocus(e) {
  try {
    return e.target.matches(':focus-visible');
  } catch {
    return true;
  }
}
