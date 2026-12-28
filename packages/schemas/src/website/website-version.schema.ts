import { z } from 'zod';

import { WexTemplateElementIdSchema, WexTemplateImageSchema, WexTemplateLinkSchema, WEX_TEMPLATE_ALT_MAX, WEX_TEMPLATE_TEXT_MAX } from '../composition/template-configuration.schema.js';

/**
 * The website versions of what a business publishes (ADR 0051): data the Studio makes from the exact record it publishes, and a
 * host checks, stores with that record and writes out as HTML and CSS. It is a closed list: a tag, an attribute or a shape of value
 * that is not named here is refused, so nothing in it can run. Within a version it is only ever added to.
 */
export const WEX_WEBSITE_PART_SCHEMA = 'wex-website-part@1';
export const WEX_WEBSITE_FOUNDATION_SCHEMA = 'wex-website-foundation@1';

/** The most bytes the JSON text of either has. */
export const WEX_WEBSITE_VERSION_BYTES_MAX = 1_048_576;
/** The most elements a part has, tags and texts together, and how deep they go. */
export const WEX_WEBSITE_NODES_MAX = 10_000;
export const WEX_WEBSITE_DEPTH_MAX = 64;

const code = (max = 120) => z.string().max(max).regex(/^[a-z0-9][a-z0-9-]*$/);
const DeviceSchema = z.enum(['desktop', 'tablet', 'mobile']);

/** What the version was made from: the SHA-256 of the record's exact JSON text, as UTF-8. */
export const WexWebsiteRecordDigestSchema = z.string().regex(/^sha256-[0-9a-f]{64}$/);

/** The tags of what a user builds. Headings and `p` are not made yet; they are here so that a host need not change for them. */
export const WEX_WEBSITE_BOX_TAGS = Object.freeze(['div', 'header', 'footer', 'main', 'article', 'section', 'aside', 'nav', 'a', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'] as const);
/** The shapes of an icon, and the attributes those and `svg` have. */
export const WEX_WEBSITE_SHAPE_TAGS = Object.freeze(['path', 'circle', 'rect'] as const);
export const WEX_WEBSITE_SHAPE_ATTRIBUTES = Object.freeze([
  'viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule', 'clip-rule', 'aria-hidden', 'focusable',
  'd', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'ry',
] as const);

/** `true` is an attribute without a value. */
const marks = z.record(z.string().max(120).regex(/^data-wex-[a-z][a-z0-9-]*$/), z.union([z.literal(true), code()]));
const shapeAttributes = z.partialRecord(z.enum(WEX_WEBSITE_SHAPE_ATTRIBUTES), z.string().max(8000).regex(/^[A-Za-z0-9 .,-]+$/))
  .refine((held) => Object.keys(held).length > 0, 'A shape has an attribute.');

/** The marks of an element, and the few attributes only its tag has. */
const withMarks = <Shape extends z.ZodRawShape>(own: Shape) => {
  const named = z.object(own).strict();
  return z.record(z.string(), z.unknown()).superRefine((held, context) => {
    const mine = Object.fromEntries(Object.entries(held).filter(([name]) => !name.startsWith('data-wex-')));
    const marked = Object.fromEntries(Object.entries(held).filter(([name]) => name.startsWith('data-wex-')));
    for (const result of [named.safeParse(mine), marks.safeParse(marked)]) if (!result.success) context.addIssue({ code: 'custom', message: result.error.message });
    if (!Object.keys(marked).length) context.addIssue({ code: 'custom', message: 'An element has a mark.' });
  });
};

export type WexWebsiteNode = string | { tag: string; attributes: Record<string, string | true>; children: WexWebsiteNode[] };

const children = () => z.array(z.lazy(() => WexWebsiteNodeSchema));
/** The name of a panel on the page: `wex-` and its element's identity. */
const panel = z.string().regex(/^wex-el-[a-z2-7]{16}$/);
const none = z.array(z.never());
const label = z.string().min(1).max(WEX_TEMPLATE_ALT_MAX).optional();

/** A text, or an element: its tag, its attributes in the order they are written, and what is in it. */
export const WexWebsiteNodeSchema: z.ZodType<WexWebsiteNode> = z.lazy(() => z.union([
  z.string().min(1).max(WEX_TEMPLATE_TEXT_MAX),
  z.object({ tag: z.literal('a'), attributes: withMarks({ href: WexTemplateLinkSchema, 'aria-label': label }), children: children() }).strict(),
  z.object({ tag: z.enum(WEX_WEBSITE_BOX_TAGS).exclude(['a']), attributes: withMarks({}), children: children() }).strict(),
  // Menus (ADR 0055): a panel, the button that opens it, and what opens it in a browser that cannot place it. No script in any of them.
  z.object({ tag: z.literal('div'), attributes: withMarks({ popover: z.literal(true), id: panel }), children: children() }).strict(),
  z.object({ tag: z.literal('button'), attributes: withMarks({ type: z.literal('button'), popovertarget: panel, 'aria-label': label }), children: children() }).strict(),
  z.object({ tag: z.literal('details'), attributes: withMarks({}), children: children() }).strict(),
  z.object({ tag: z.literal('summary'), attributes: withMarks({ 'aria-label': label }), children: children() }).strict(),
  z.object({ tag: z.literal('img'), attributes: withMarks({ src: WexTemplateImageSchema.shape.src, alt: WexTemplateImageSchema.shape.alt }), children: none }).strict(),
  z.object({ tag: z.literal('svg'), attributes: shapeAttributes, children: z.array(z.object({ tag: z.enum(WEX_WEBSITE_SHAPE_TAGS), attributes: shapeAttributes, children: none }).strict()) }).strict(),
])) as z.ZodType<WexWebsiteNode>;

/** An element's own values on a device: a typed size, or an added colour by its name in the Foundation. */
const PartValuesSchema = z.object({
  device: DeviceSchema,
  element: WexTemplateElementIdSchema,
  set: z.record(z.string().max(120).regex(/^--wex-template-[a-z][a-z-]*$/), z.string().max(200).regex(/^(?:[1-9][0-9]{0,3}(?:px|%|deg)|var\(--wex-business-added-[a-z0-9-]+\))$/))
    .refine((held) => Object.keys(held).length > 0, 'Values are not empty.'),
}).strict();

/** How many nodes a part has, how deep they go, and the elements' identities. */
function measured(root: WexWebsiteNode) {
  let [count, depth] = [0, 0];
  const ids = new Set<unknown>();
  const panels: unknown[] = [];
  const opened: unknown[] = [];
  const next: Array<[WexWebsiteNode, number]> = [[root, 1]];
  for (let each = next.pop(); each; each = next.pop()) {
    const [node, level] = each;
    count += 1;
    depth = Math.max(depth, level);
    if (typeof node === 'string') continue;
    ids.add(node.attributes['data-wex-id']);
    if ('id' in node.attributes) panels.push(node.attributes.id);
    if ('popovertarget' in node.attributes) opened.push(node.attributes.popovertarget);
    for (const child of node.children) next.push([child, level + 1]);
  }
  return { count, depth, ids, panels, opened };
}

/** Too deep or too many is refused before anything goes through them one inside another. */
const within = (value: unknown) => {
  let count = 0;
  const next: Array<[unknown, number]> = [[value, 0]];
  for (let each = next.pop(); each; each = next.pop()) {
    const [held, level] = each;
    if (typeof held !== 'object' || held === null) continue;
    // A node is an object in a list, so two levels; the record, its lists and attributes are a few more.
    if ((count += 1) > WEX_WEBSITE_NODES_MAX * 4 || level > WEX_WEBSITE_DEPTH_MAX * 2 + 4) return false;
    for (const child of Object.values(held)) next.push([child, level + 1]);
  }
  return true;
};

/** One published template as a website shows it. `root` is what it is written as, `values` what no rule of the website CSS can hold. */
export const WexWebsitePartSchema = z.unknown().refine(within, { message: 'The part is too large.', abort: true }).pipe(z.object({
  schema: z.literal(WEX_WEBSITE_PART_SCHEMA),
  template: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  record: WexWebsiteRecordDigestSchema,
  root: WexWebsiteNodeSchema.refine((node) => typeof node !== 'string', 'A part is an element.'),
  values: z.array(PartValuesSchema),
}).strict().superRefine(({ root, values }, context) => {
  const { count, depth, ids, panels, opened } = measured(root);
  if (count > WEX_WEBSITE_NODES_MAX || depth > WEX_WEBSITE_DEPTH_MAX) context.addIssue({ code: 'custom', message: 'The part is too large.' });
  if (values.some(({ element }) => !ids.has(element))) context.addIssue({ code: 'custom', message: 'Values are for an element of the part.' });
  // Each panel is on the page once and has the one button that opens it.
  if (new Set(panels).size !== panels.length || [...panels].sort().join() !== [...opened].sort().join()) context.addIssue({ code: 'custom', message: 'A panel has its button.' });
}));

const FoundationValueSchema = z.string().max(200).regex(/^(?:#[0-9a-f]{6}|0px|normal|var\(--wex-[a-z][a-z0-9-]*\))$/);

/** The published Foundation for the whole site: `values` by name for every device or one, and the ink that reads on each of its colours. */
export const WexWebsiteFoundationSchema = z.object({
  schema: z.literal(WEX_WEBSITE_FOUNDATION_SCHEMA),
  record: WexWebsiteRecordDigestSchema,
  values: z.array(z.object({
    device: z.enum(['all', ...DeviceSchema.options]),
    set: z.record(z.string().max(200).regex(/^--wex-business-(?:colour|added|foundation)-[a-z0-9-]+$/), FoundationValueSchema).refine((held) => Object.keys(held).length > 0, 'Values are not empty.'),
  }).strict()).max(4).refine((held) => new Set(held.map(({ device }) => device)).size === held.length, 'A device has its values once.'),
  inks: z.array(z.object({ background: code(), ink: z.enum(['black', 'white']) }).strict()).max(1000),
}).strict();

/** `website.json` of a Studio release: which versions its CSS draws, that CSS and the fonts, and when each device is on. */
export const WexWebsiteReleaseSchema = z.object({
  contract: z.literal('wex-website@1'),
  parts: z.array(z.string()).min(1),
  foundations: z.array(z.string()).min(1),
  /** In the order they go into the page; the business's Foundation and the parts' values come after them. */
  styles: z.array(z.string().regex(/^assets\/[A-Za-z0-9._-]+\.css$/)).min(1),
  /** Same-origin files, each loaded with `defer` (ADR 0057). A release before them has none. */
  scripts: z.array(z.string().regex(/^assets\/[A-Za-z0-9._-]+\.js$/)).optional(),
  devices: z.object({ desktop: z.string(), tablet: z.string(), mobile: z.string() }).strict(),
}).strict();

export type WexWebsitePart = z.infer<typeof WexWebsitePartSchema>;
export type WexWebsiteFoundation = z.infer<typeof WexWebsiteFoundationSchema>;
export type WexWebsiteRelease = z.infer<typeof WexWebsiteReleaseSchema>;

/** What a host has of a published template, by the version of its part. */
export const WexWebsitePartListSchema = z.array(z.object({ id: z.string(), contract: z.string() }).strict());
/** What a host has of the published Foundation; null when it has no website version. */
export const WexWebsiteFoundationStateSchema = z.object({ contract: z.string() }).strict().nullable();
