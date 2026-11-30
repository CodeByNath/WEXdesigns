/** @typedef {import('./admin-station-services.js').ServiceStationSnapshot} ServiceStationSnapshot */
/* The PADI courses listed at qldscubadive.com.au/padi-courses-gold-coast, with their listed prices. Pending and Disabled are demo statuses that preview the pill modes. */
/** @type {readonly (readonly [string, string, string, number, 'pending'|'disabled'|'active', string])[]} */
const previewRows = [
  ['PADI SCUBA Diver Course', 'PADI Course', 'QSDXXXXX', 425, 'active', '1544551763-46a013bb70d5'],
  ['PADI Refresher Course', 'PADI Course', 'QSDX0002', 299, 'active', '1530053969600-caed2596d242'],
  ['PADI Open Water Diver Course', 'PADI Course', 'QSDX0003', 495, 'active', '1507525428034-b723cf961d3e'],
  ['PADI Advanced Open Water Diver Course', 'PADI Course', 'QSDX0004', 545, 'pending', '1510414842594-a61c69b5ae57'],
  ['PADI Rescue Diver Course', 'PADI Course', 'QSDX0005', 550, 'active', '1473116763249-2faaef81ccda'],
  ['PADI DiveMaster Course', 'PADI Course', 'QSDX0006', 1600, 'disabled', '1500375592092-40eb2168fd21'],
];

/** @type {ServiceStationSnapshot} */
export const allServicesPreviewSnapshot = Object.freeze({
  stationId: 'preview-station',
  services: Object.freeze(previewRows.map(([name, category, id, value, status, photo]) => Object.freeze({
    name, category, id, value, status, imageUrl: `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=700&q=80`,
  }))),
});

