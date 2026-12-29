/**
 * The business's logo for the templates (ADR 0060): the picture the host gives of its own profile, the same connection the Studio's Header reads
 * (ADR 0023). A template only names it, with the Image setting `image-source`; its address is never in a saved template.
 * @typedef {{ src: string, alt: string }} Picture
 * @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement
 */
export const IMAGE_SOURCE = 'image-source';
export const BUSINESS_LOGO = 'business-logo';

/** @type {Picture | null} */
let logo = null;

/** Taken once, when the Studio starts. @param {import('@weerax/schemas').LogoPresentationProperties | undefined} given */
export function setBusinessLogo(given) {
  logo = given?.imageUrl ? { src: given.imageUrl, alt: 'Logo' } : null;
}

/** Null while the host gives none. */
export const businessLogo = () => logo;

/** The element with the logo as the picture of each Image that shows it, and none there while there is no logo.
 * @param {TemplateElement} element @param {Picture | null} picture @returns {TemplateElement} */
export function withBusinessLogo(element, picture) {
  const { content, ...rest } = element;
  const shown = element.type === 'image' && element.settings.all?.[IMAGE_SOURCE] === BUSINESS_LOGO
    ? picture && { kind: /** @type {const} */ ('static'), image: picture } : content;
  return { ...rest, ...(shown ? { content: shown } : {}), children: element.children.map((child) => withBusinessLogo(child, picture)) };
}
