import { WEX_WEBSITE_SETTINGS, WexWebsiteSettingsSchema } from '@weerax/schemas';
import { createHostState, hasMethods } from './admin-station-host-state.js';

/**
 * The settings of the host's website that the Studio can switch (ADR 0065). The host's adapter keeps them and does what they say; WEX has the
 * settings there are and their words. Without an adapter there are none, and the Studio is as it was.
 * @typedef {import('@weerax/schemas').WexWebsiteSettingsAdapter} SettingsAdapter
 * @typedef {import('@weerax/schemas').WexWebsiteSettingId} SettingId
 */

/** What each is called and does, with the host's own name for its platform. @type {Readonly<Record<SettingId, { name: (platform: string) => string, about: (platform: string) => string }>>} */
const WORDS = Object.freeze({
  'admin-bar': {
    name: (platform) => `${platform} admin bar`,
    about: (platform) => `The bar ${platform} puts at the top of the website for people who are signed in.`,
  },
  'page-title': {
    name: (platform) => `${platform} page title`,
    about: (platform) => `The title ${platform} prints on pages that WEX presents. Other pages, the browser tab and search engines keep theirs.`,
  },
  'exit-link': {
    name: (platform) => `Exit to ${platform}`,
    about: (platform) => `The link in the account menu. Without it, administrators can still open ${platform} at its own address.`,
  },
});

/** @param {SettingsAdapter} adapter */
export function createWebsiteSettingsStore(adapter) {
  const { state, load, change, onChange } = createHostState({
    parse: (answer) => WexWebsiteSettingsSchema.parse(answer), load: () => adapter.load(), unreadable: 'The settings of this website could not be read.',
  });
  /** What is stored; null where this website cannot do it, or nothing is known yet. @param {SettingId} id */
  const valueOf = (id) => state().now?.settings.find((each) => each.id === id)?.value ?? null;
  return {
    state, load, onChange, valueOf,
    /** Every setting WEX has, as this website has it; one it does not have is there too, without a value. */
    rows() {
      const { now } = state();
      return now ? WEX_WEBSITE_SETTINGS.map((id) => ({
        id, name: WORDS[id].name(now.platform), about: WORDS[id].about(now.platform), value: valueOf(id),
        reason: now.settings.find((each) => each.id === id)?.reason ?? null,
      })) : [];
    },
    /** Gives back why it was not saved, or null. The website's answer counts, not what was asked. @param {SettingId} id @param {boolean} value */
    async save(id, value) {
      const { now } = state();
      if (!now) return 'The settings of this website could not be read.';
      return await change(() => adapter.save(id, value, now.revision)) ?? (valueOf(id) === value ? null : 'The website did not change this.');
    },
  };
}
/** @typedef {ReturnType<typeof createWebsiteSettingsStore>} WebsiteSettingsStore */

/** @type {WeakMap<Element, WebsiteSettingsStore>} */
const stores = new WeakMap();

/** @param {unknown} value @returns {value is SettingsAdapter} */
const isSettingsAdapter = (value) => hasMethods(value, ['load', 'save']);

/** Registers the host's adapter for one mounted Admin shell; anything else is ignored. @param {Element} shell @param {unknown} adapter */
export function setWebsiteSettingsAdapter(shell, adapter) {
  if (isSettingsAdapter(adapter)) stores.set(shell, createWebsiteSettingsStore(adapter));
}

/** @param {Element} shell */
export const websiteSettingsFor = (shell) => stores.get(shell) ?? null;
