/** Closing one dialog must not unlock the page while another is open. */
export function syncDialogScroll() {
  document.body.classList.toggle('menu-open', Boolean(document.querySelector('dialog[open]')));
}
