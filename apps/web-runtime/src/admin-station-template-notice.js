/** What the Editor says above Layers: what is asked for while a place is chosen, or why something was not done, with a way out of it.
 * @param {Document} document @param {string} words @param {string} button @param {() => void} leave */
export function createTemplateNotice(document, words, button, leave) {
  const box = document.createElement('div');
  box.className = 'wex-admin-template-placing';
  const text = document.createElement('p');
  text.className = 'wex-type-body-small-regular';
  text.setAttribute('role', 'status');
  text.textContent = words;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'wex-button wex-button--small wex-button--neutral';
  close.textContent = button;
  close.addEventListener('click', leave);
  box.append(text, close);
  return box;
}
