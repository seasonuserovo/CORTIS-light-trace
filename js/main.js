/* -------------------------------------------------------------------------- */
/* Boot                                                                       */
/*                                                                            */
/* Loaded last: every screen, helper and piece of state is defined by now.   */
/* -------------------------------------------------------------------------- */

try {
  // A #screen in the URL wins over the saved screen, so a shared link
  // opens on the page it points at.
  const hashed = screenFromHash();
  if (hashed) state.screen = hashed;
  render();
  // Replace, not push: the first screen should not be a history entry.
  replaceScreenHash(state.screen);
} catch (error) {
  console.error(error);
  showRecoveryScreen();
}

window.addEventListener("popstate", restoreScreenFromHistory);
