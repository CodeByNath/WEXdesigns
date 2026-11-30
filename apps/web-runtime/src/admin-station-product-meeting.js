import { createComboTabs } from './admin-station-product-combo-tabs.js';
import { createProductSectionHead } from './admin-station-product-sections.js';
import { labelledRows, node, productSummaryFixture } from './admin-station-product-summary.js';
import { syncPresentationFieldStatus } from './admin-station-field-status.js';

/** @typedef {{ time: string, label: string, address: string, mapUrl: string }} MeetingPoint */

/* Presentation-only values transcribed from the Owner's Meeting reference. */
/** @type {ReadonlyArray<MeetingPoint>} */
const meetingPointsFixture = Object.freeze([
  { time: '7:00 am', label: 'Emporium Hotel, Southbank', address: 'Emporium Hotel South Bank, 267 Grey St, South Brisbane QLD 4101', mapUrl: '' },
  { time: '7:05 am', label: 'Mantra, Southbank', address: 'Mantra South Bank Brisbane, 161 Grey St, South Brisbane QLD 4101', mapUrl: '' },
  { time: '7:15 am', label: 'Sofitel Brisbane Central', address: 'Sofitel Brisbane Central, 249 Turbot St, Brisbane City QLD 4000', mapUrl: '' },
  { time: '7:30 am', label: 'Royal on The Park', address: 'Royal on The Park Brisbane, 152 Alice St, Brisbane City QLD 4001', mapUrl: '' },
]);

/** @typedef {{ isCombo?: boolean, groups?: ReadonlyArray<{ label: string, point?: MeetingPoint, points?: ReadonlyArray<MeetingPoint> }> }} MeetingOptions */

/* Owner-authorised sample points for the combo presentation preview. */
/** @type {MeetingOptions} */
const meetingOptionsFixture = Object.freeze({
  isCombo: productSummaryFixture.isCombo,
  groups: Object.freeze([
    { label: 'Natural Bridge Tour', point: { time: '8:45 am', label: 'Natural Bridge Tour pickup', address: 'Emporium Hotel South Bank, 267 Grey St, South Brisbane QLD 4101', mapUrl: '' } },
    { label: 'Hot Air Balloon Flight', point: { time: '4:30 am', label: 'Hotel reception pickup', address: 'Sheraton Grand Mirage Resort, 71 Sea World Drive, Main Beach QLD 4217', mapUrl: '' } },
  ]),
});

/** The first activity keeps every reference point, the others their one sample point.
 * @param {ReadonlyArray<MeetingPoint>} points @param {MeetingPoint} point @param {number} index */
const activityPoints = (points, point, index) => (index === 0 ? points : [point]);

/** @typedef {{ label: string, points: ReadonlyArray<MeetingPoint> }} MeetingGroup */
/** @typedef {{ isCombo?: boolean, points: ReadonlyArray<MeetingPoint>, groups?: ReadonlyArray<MeetingGroup> }} ProductMeeting */

/* The same preview values per activity, as the Meeting editor edits them. */
/** @type {ProductMeeting} */
export const productMeetingFixture = Object.freeze({
  isCombo: meetingOptionsFixture.isCombo === true,
  points: meetingPointsFixture,
  groups: Object.freeze((meetingOptionsFixture.groups ?? []).map((group, index) => (
    Object.freeze({ label: group.label, points: group.point ? activityPoints(meetingPointsFixture, group.point, index) : [] })
  ))),
});

/**
 * Read-only meeting points; optional map URLs print only when supplied.
 * @param {HTMLElement} shell
 * @param {ReadonlyArray<MeetingPoint>} [points]
 * @param {MeetingOptions} [options]
 * @param {string} [scopeId]
 * @returns {HTMLElement}
 */
export function createProductMeeting(shell, points = meetingPointsFixture, options = meetingOptionsFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = node(document, 'section', 'wex-admin-product-meeting');
  section.setAttribute('aria-label', 'Product meeting');
  section.append(createProductSectionHead(document, 'meeting'));
  /** Meeting points are one editor field (a list), so every row follows its Off status; a combo's rows follow that
   * combo's own field (`-combo-<place>`).
   * @param {MeetingPoint} point @param {number} index @param {string} [suffix] */
  const meetingPoint = (point, index, suffix = '') => {
    const group = node(document, 'section', 'wex-admin-product-meeting__point');
    const title = `Meeting point ${index + 1}`;
    group.setAttribute('aria-label', title);
    const rows = labelledRows(document, [
      ['Time', node(document, 'p', 'wex-admin-product-meeting__value wex-type-navigation-small-semibold', point.time)],
      ['Label', node(document, 'p', 'wex-admin-product-meeting__value wex-type-navigation-small-semibold', point.label)],
      ['Address', node(document, 'p', 'wex-admin-product-meeting__value wex-type-navigation-small-semibold', point.address)],
      ...(point.mapUrl ? [/** @type {readonly [string, Node]} */ (['Map URL', node(document, 'p', 'wex-admin-product-meeting__value wex-type-navigation-small-semibold', point.mapUrl)])] : []),
    ]);
    for (const row of rows.children) row.setAttribute('data-presentation-field', `meeting-points${suffix}`);
    syncPresentationFieldStatus(rows, scopeId);
    group.append(node(document, 'h4', 'wex-admin-product-meeting__title wex-type-navigation-small-semibold', title), rows);
    return group;
  };
  const groups = options.isCombo === true ? options.groups ?? [] : [];
  const firstGroup = groups[0];
  if (!firstGroup) {
    section.append(...points.map((point, index) => meetingPoint(point, index)));
    return section;
  }
  const { tabs, panel } = createComboTabs(document, {
    tabsClass: 'wex-admin-product-meeting__groups',
    label: 'Combo meeting groups',
    panelClass: 'wex-admin-product-meeting__group',
    groups,
    content: (group, index) => (group.points ?? (group.point ? activityPoints(points, group.point, index) : [])).map((point, at) => meetingPoint(point, at, `-combo-${index}`)),
  });
  section.append(tabs, panel);
  return section;
}
