// The movement when a tile opens: the tile itself grows into the new page.
// The browser does the work (View Transitions). Older browsers simply change the page.

// Waits until React has put the new page on the screen
function waitForPage(changePage) {
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      resolve();
    });
    observer.observe(document.getElementById("root"), { childList: true, subtree: true });
    setTimeout(resolve, 300); // in any case, go on
    changePage();
  });
}

export function openWorld(event, changePage) {
  const newTab = event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (newTab || calm || !document.startViewTransition) return; // the normal link does its job

  event.preventDefault();
  const tile = event.currentTarget;
  document.documentElement.style.setProperty("--opening", getComputedStyle(tile).backgroundColor);
  tile.style.viewTransitionName = "world"; // the old picture: the tile
  const transition = document.startViewTransition(async () => {
    tile.style.viewTransitionName = "";
    await waitForPage(changePage);
    document.querySelector("main").style.viewTransitionName = "world"; // the new picture: the page
  });
  transition.finished.finally(() => {
    const main = document.querySelector("main");
    if (main) main.style.viewTransitionName = "";
  });
}
