/** Just enough of a DOM for a template: a tree of elements with attributes. */
export const document = { createElement: () => element(), createElementNS: () => element(), createTextNode: (text) => ({ text }), createComment: () => element() };
export function element(attributes = {}) {
  const held = new Map(Object.entries(attributes));
  const kebab = (key) => `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  const self = {
    ownerDocument: document, parentElement: null, childNodes: [],
    dataset: new Proxy({}, { set: (_, key, value) => { held.set(kebab(key), String(value)); return true; }, get: (_, key) => held.get(kebab(key)) }),
    className: '',
    classList: { contains: (name) => self.className.split(' ').includes(name) },
    get children() { return self.childNodes.filter((node) => node.getAttribute); },
    getAttribute: (name) => held.get(name) ?? null,
    hasAttribute: (name) => held.has(name),
    setAttribute: (name, value) => { held.set(name, String(value)); },
    removeAttribute: (name) => { held.delete(name); },
    toggleAttribute: (name, on) => { if (on) held.set(name, ''); else held.delete(name); },
    append: (...nodes) => nodes.forEach((node) => self.insertBefore(node, null)),
    insertBefore: (node, before) => {
      node.remove?.();
      self.childNodes.splice(before ? self.childNodes.indexOf(before) : self.childNodes.length, 0, node);
      if (node.getAttribute) node.parentElement = self;
    },
    replaceChild: (node, old) => { self.insertBefore(node, old); old.remove(); },
    cloneNode: () => {
      const copy = element(Object.fromEntries(held));
      copy.className = self.className;
      copy.append(...self.children.map((child) => child.cloneNode()));
      return copy;
    },
    replaceChildren: (...nodes) => { self.childNodes.forEach((node) => { if (node.getAttribute) node.parentElement = null; }); self.childNodes = []; self.append(...nodes); },
    remove: () => { if (self.parentElement) self.parentElement.childNodes = self.parentElement.childNodes.filter((node) => node !== self); self.parentElement = null; },
    contains: (other) => { for (let at = other; at; at = at.parentElement) if (at === self) return true; return false; },
    closest: () => { for (let at = self; at; at = at.parentElement) if (at.hasAttribute('data-admin-template-editor')) return at; return null; },
    querySelector: () => self.children[0] ?? null,
    querySelectorAll: () => self.children.flatMap((child) => [child, ...child.querySelectorAll()]),
    dispatchEvent: () => true,
  };
  return self;
}
