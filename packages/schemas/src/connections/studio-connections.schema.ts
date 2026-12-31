import { z } from 'zod';

/**
 * What a Studio may do on a website beyond storing and drawing, and an administrator's decision about it (ADR 0064). The host has the list, writes
 * its words, checks who may decide, keeps the decisions and applies them. WEX only shows them and passes on yes or no.
 */
const WordsSchema = z.string().trim().min(1).max(2000);

/** What an administrator is told, each part in the host's own words. WEX has the headings. */
export const WexConnectionAboutSchema = z.object({
  provider: WordsSchema,
  purpose: WordsSchema,
  resources: WordsSchema,
  /** Where it is used: which pages, whose browser. */
  runs: WordsSchema,
  permissions: WordsSchema,
  ifApproved: WordsSchema,
  /** Also what happens once it is stopped. */
  ifDeclined: WordsSchema,
}).strict();

export const WexConnectionStatusSchema = z.enum([
  /** Nothing was decided, or for less than it is now. */
  'ask',
  'active',
  'declined',
  /** Approved, but not usable now. */
  'waiting',
  'unavailable',
]);

export const WexConnectionDecisionSchema = z.enum(['approved', 'declined']);

/** One the host does not know has no `id`, `about` or `offer`: it can only be shown, as unavailable. */
export const WexConnectionSchema = z.object({
  /** For one that lets a website draw more, the name that `websiteDraws` has for it. */
  id: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).nullable(),
  name: z.string().trim().min(1).max(200),
  about: WexConnectionAboutSchema.nullable(),
  status: WexConnectionStatusSchema,
  /** Why it is waiting or unavailable. */
  reason: WordsSchema.nullable(),
  /** The one that stands. `by` is null for someone who is no longer there. */
  decision: z.object({ is: WexConnectionDecisionSchema, by: z.string().min(1).max(200).nullable(), at: z.string().datetime({ offset: true }) }).strict().nullable(),
  /** Names exactly what was shown. A decision is sent with it, and the host refuses one that is no longer true. */
  offer: z.string().min(1).max(500).nullable(),
}).strict()
  .refine(({ id, about, offer, status }) => status === 'unavailable' || (id !== null && about !== null && offer !== null),
    'One that can be decided needs an id, an offer and every part of what it is about.');

export const WexConnectionsSchema = z.object({
  /** Whether the person signed in may decide. The host checks it again with each decision. */
  mayDecide: z.boolean(),
  connections: z.array(WexConnectionSchema).max(100)
    .refine((all) => { const ids = all.flatMap(({ id }) => id ?? []); return new Set(ids).size === ids.length; }, 'A connection is there twice.'),
}).strict();

export type WexConnectionAbout = z.infer<typeof WexConnectionAboutSchema>;
export type WexConnectionStatus = z.infer<typeof WexConnectionStatusSchema>;
export type WexConnectionDecision = z.infer<typeof WexConnectionDecisionSchema>;
export type WexConnection = z.infer<typeof WexConnectionSchema>;
export type WexConnections = z.infer<typeof WexConnectionsSchema>;

/** The optional `connectionAdapter` of the Studio host options. Without it the Studio has no Connections. */
export interface WexConnectionAdapter {
  load(): Promise<WexConnections>;
  /** Resolves with what is true once it is stored and applied, and rejects otherwise, with words for the person. */
  decide(id: string, decision: WexConnectionDecision, offer: string): Promise<WexConnections>;
}
