(function () {
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(function () {});
  }

  const header = document.getElementById("stagenHeader");
  if (!header) return;

  const inner = header.querySelector(".stagen-header-inner");
  const menu = document.getElementById("stagen-site-menu");
  const dropdownLi = header.querySelector(".stagen-nav-dropdown");
  const trigger = header.querySelector(".stagen-dropdown-trigger");
  const submenu = document.getElementById("stagen-company-submenu");

  if (!inner || !menu || !dropdownLi || !trigger || !submenu) return;

  const canHover = window.matchMedia("(hover: hover)");
  const supportsAnchorArea = typeof CSS !== "undefined" && CSS.supports && CSS.supports("position-area", "block-end");
  let lastCollapsedWidth = 0;
  let hoverPreview = false;
  let rafMeasure = 0;

  function isPopoverOpen(el) {
    try {
      return el.matches(":popover-open");
    } catch {
      return el.classList.contains(":popover-open");
    }
  }

  function safeShowPopover(el, source) {
    try {
      if (typeof el.showPopover === "function") {
        el.showPopover(source ? { source: source } : undefined);
      }
    } catch {}
  }

  function safeHidePopover(el) {
    try {
      if (typeof el.hidePopover === "function") {
        el.hidePopover();
      }
    } catch {}
  }

  function positionSubmenuFallback() {
    if (supportsAnchorArea) return;
    const tRect = trigger.getBoundingClientRect();
    const sRect = submenu.getBoundingClientRect();
    const gap = 8;
    let top = tRect.bottom + gap;
    if (top + sRect.height > window.innerHeight - gap && tRect.top - sRect.height - gap >= gap) {
      top = tRect.top - sRect.height - gap;
    }
    const maxLeft = Math.max(gap, window.innerWidth - sRect.width - gap);
    const left = Math.min(Math.max(gap, tRect.left), maxLeft);
    submenu.style.top = Math.round(top) + "px";
    submenu.style.left = Math.round(left) + "px";
  }

  function syncLayout(forceMeasure) {
    const isCurrentlyWide = header.classList.contains("is-wide");
    const currentWidth = header.clientWidth;

    if (!forceMeasure && !isCurrentlyWide && lastCollapsedWidth > 0 && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasMenuOpen = !isCurrentlyWide && isPopoverOpen(menu);

    header.classList.add("is-measuring");
    header.classList.add("is-wide");
    menu.removeAttribute("popover");
    submenu.setAttribute("popover", "auto");
    submenu.hidden = false;

    const wide = inner.scrollWidth <= inner.clientWidth + 1;

    if (wide) {
      lastCollapsedWidth = 0;
      trigger.setAttribute("aria-expanded", String(isPopoverOpen(submenu)));
    } else {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      submenu.removeAttribute("popover");
      submenu.hidden = true;
      submenu.style.top = "";
      submenu.style.left = "";
      trigger.setAttribute("aria-expanded", "false");
      lastCollapsedWidth = currentWidth;
      if (wasMenuOpen) {
        safeShowPopover(menu);
      }
    }

    cancelAnimationFrame(rafMeasure);
    rafMeasure = requestAnimationFrame(function () {
      header.classList.remove("is-measuring");
    });
  }

  syncLayout(true);

  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(function () {
      syncLayout(false);
    });
    ro.observe(header);
    ro.observe(menu);
  } else {
    window.addEventListener("resize", function () {
      syncLayout(false);
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      syncLayout(true);
    });
  }

  trigger.addEventListener("click", function (event) {
    if (!header.classList.contains("is-wide")) {
      const nextHidden = !submenu.hidden;
      submenu.hidden = nextHidden;
      trigger.setAttribute("aria-expanded", String(!nextHidden));
      return;
    }
    if (hoverPreview) {
      event.preventDefault();
      hoverPreview = false;
    }
  });

  dropdownLi.addEventListener("pointerenter", function (event) {
    if (!header.classList.contains("is-wide")) return;
    if (!canHover.matches || event.pointerType === "touch") return;
    if (!isPopoverOpen(submenu)) {
      hoverPreview = true;
      safeShowPopover(submenu, trigger);
    }
  });

  dropdownLi.addEventListener("pointerleave", function () {
    if (!header.classList.contains("is-wide")) return;
    if (hoverPreview) {
      hoverPreview = false;
      safeHidePopover(submenu);
    }
  });

  dropdownLi.addEventListener("focusout", function (event) {
    if (!header.classList.contains("is-wide")) return;
    if (event.relatedTarget && !dropdownLi.contains(event.relatedTarget)) {
      if (isPopoverOpen(submenu)) {
        hoverPreview = false;
        safeHidePopover(submenu);
      }
    }
  });

  submenu.addEventListener("toggle", function (event) {
    const opened = event.newState === "open";
    trigger.setAttribute("aria-expanded", String(opened));
    if (!opened) {
      hoverPreview = false;
    } else if (header.classList.contains("is-wide")) {
      positionSubmenuFallback();
    }
  });

  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (header.classList.contains("is-wide")) {
        if (isPopoverOpen(submenu)) {
          hoverPreview = false;
          safeHidePopover(submenu);
        }
      } else {
        if (isPopoverOpen(menu)) {
          safeHidePopover(menu);
        }
        submenu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  });

  function updateScrolled() {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", updateScrolled, { passive: true });
  updateScrolled();
})();
