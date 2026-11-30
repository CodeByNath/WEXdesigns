/** Mounts the empty Dashboard workspace.
 * @param {HTMLElement} shell
 */
export function mountDashboardBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  if (!(main instanceof HTMLElement)) return;

  const dashboard = shell.ownerDocument.createElement('section');
  dashboard.className = 'wex-admin-dashboard';
  main.replaceChildren(dashboard);
}
