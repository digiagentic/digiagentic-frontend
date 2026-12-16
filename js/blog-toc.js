/* Highlights the section being read in the blog table of contents. */
(() => {
  const toc = document.querySelector(".blog-toc");
  if (!toc) return;

  const items = [...toc.querySelectorAll('a[href^="#"]')]
    .map((link) => ({
      link,
      target: document.getElementById(decodeURIComponent(link.hash.slice(1))),
    }))
    .filter((item) => item.target);
  let current = null;
  let queued = false;

  const update = () => {
    queued = false;
    let active = null;
    for (const item of items) {
      if (item.target.getBoundingClientRect().top > 140) break;
      active = item.link;
    }
    if (active === current) return;
    current?.removeAttribute("aria-current");
    active?.setAttribute("aria-current", "location");
    current = active;

    // Keep the active link visible when the list itself scrolls.
    if (active && toc.scrollHeight > toc.clientHeight) {
      toc.scrollTop = active.offsetTop - toc.offsetTop - toc.clientHeight / 2;
    }
  };

  addEventListener("scroll", () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
})();
