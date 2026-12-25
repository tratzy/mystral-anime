import { h, esc } from '../utils.js';

export function toast(message, ms = 2600) {
  let host = document.querySelector('.toasts');
  if (!host) {
    host = h('<div class="toasts" role="status" aria-live="polite"></div>');
    document.body.append(host);
  }
  const el = h(`<div class="toast">${esc(message)}</div>`);
  host.append(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 250);
  }, ms);
}
