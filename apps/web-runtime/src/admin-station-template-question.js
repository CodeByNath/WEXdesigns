/**
 * A question asked on its own over the page, before something is lost (Owner-directed, 28 December 2026; ADR 0049): what it is about, the
 * words, Cancel and a red button. Everything behind it waits; Escape, Cancel and a click beside it leave everything as it was.
 * @param {HTMLElement} from the control it is asked from, which has the focus again after Cancel
 * @param {{ title: string, text: string, button: string, submit: () => Promise<string | void>, done?: () => void }} options `submit` may give
 *   back words to show, when it could not be done; `done` follows once the question is gone.
 */
export function askTemplateQuestion(from, { title, text, button, submit, done }) {
  const document = from.ownerDocument;
  const dialog = document.createElement('dialog');
  dialog.className = 'wex-admin-template-question';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-label', title);
  const heading = document.createElement('h3');
  heading.className = 'wex-admin-template-question__title wex-component-title';
  heading.textContent = title;
  const words = document.createElement('p');
  words.id = 'wex-admin-template-question-text';
  words.className = 'wex-admin-template-question__text wex-type-body-small-regular';
  words.setAttribute('role', 'status');
  words.textContent = text;
  dialog.setAttribute('aria-describedby', words.id);
  /** @param {string} tone @param {string} label */
  const action = (tone, label) => {
    const each = document.createElement('button');
    each.type = 'button';
    each.className = `wex-button wex-button--small wex-button--${tone}`;
    each.textContent = label;
    return each;
  };
  const cancel = action('neutral', 'Cancel');
  const send = action('danger', button);
  const actions = document.createElement('div');
  actions.className = 'wex-admin-template-question__actions';
  actions.append(cancel, send);
  const body = document.createElement('div');
  body.className = 'wex-admin-template-question__body';
  body.append(heading, words, actions);
  dialog.append(body);

  let busy = false;
  const close = () => { dialog.close(); dialog.remove(); };
  const leave = () => { if (!busy) { close(); from.focus(); } };
  cancel.addEventListener('click', leave);
  // Only the space around the body is the dialog itself.
  dialog.addEventListener('click', (event) => { event.stopPropagation(); if (event.target === dialog) leave(); });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); leave(); });
  // The Modal behind has its own Escape.
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); leave(); }
  });
  send.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    send.disabled = true;
    cancel.disabled = true;
    const problem = await submit();
    busy = false;
    if (!problem) { close(); done?.(); return; }
    words.textContent = problem;
    send.disabled = false;
    cancel.disabled = false;
    cancel.focus();
  });
  // In the Modal, whose tokens it takes and whose outside click it is then no part of.
  (from.closest('.wex-admin-modal__surface') ?? document.body).append(dialog);
  dialog.showModal();
  // Never the red button, so a key held down cannot answer it.
  cancel.focus();
}
