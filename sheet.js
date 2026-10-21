let activeClose = null;

export function openSheet({ title, content, onClose } = {}) {
  if (activeClose) {
    activeClose(true);
  }

  const root = document.getElementById("sheet-root");
  if (!root) {
    return { close: () => {} };
  }

  const previousFocus = document.activeElement;
  const htmlEl = document.documentElement;
  htmlEl.style.overflow = "hidden";

  const backdrop = document.createElement("div");
  backdrop.className = "sheet-backdrop";

  const dialog = document.createElement("div");
  dialog.className = "sheet-panel";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", title || "Details");
  dialog.dataset.snap = "half";

  const handleBar = document.createElement("div");
  handleBar.className = "sheet-handle-area";
  const pill = document.createElement("div");
  pill.className = "sheet-handle-bar";
  handleBar.appendChild(pill);

  const header = document.createElement("div");
  header.className = "sheet-header";

  const titleEl = document.createElement("h2");
  titleEl.className = "sheet-title";
  titleEl.textContent = title || "";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "sheet-close-btn";
  closeBtn.setAttribute("aria-label", "Close sheet");
  closeBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M18 6L6 18M6 6l12 12"/></svg>`;

  header.appendChild(titleEl);
  header.appendChild(closeBtn);

  const body = document.createElement("div");
  body.className = "sheet-body";
  if (content instanceof HTMLElement) {
    body.appendChild(content);
  }

  dialog.appendChild(handleBar);
  dialog.appendChild(header);
  dialog.appendChild(body);
  backdrop.appendChild(dialog);
  root.appendChild(backdrop);

  let closed = false;
  let pushedState = false;

  try {
    history.pushState({ auraSheet: true }, "");
    pushedState = true;
  } catch (_) {}

  function getFocusable() {
    return Array.from(
      dialog.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab") {
      const focusable = getFocusable();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function onPopState() {
    pushedState = false;
    close(true);
  }

  let startY = 0;
  let currentY = 0;
  let dragging = false;

  handleBar.addEventListener("pointerdown", (e) => {
    dragging = true;
    startY = e.clientY;
    currentY = 0;
    dialog.style.transition = "none";
    try {
      handleBar.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  handleBar.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    currentY = e.clientY - startY;
    if (currentY < -140) currentY = -140;
    dialog.style.transform = `translateY(${Math.max(-90, currentY)}px)`;
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    dialog.style.transition = "";
    dialog.style.transform = "";
    if (currentY > 110) {
      close();
    } else if (currentY < -45) {
      dialog.dataset.snap = "full";
    } else if (currentY > 45 && dialog.dataset.snap === "full") {
      dialog.dataset.snap = "half";
    }
  }

  handleBar.addEventListener("pointerup", endDrag);
  handleBar.addEventListener("pointercancel", endDrag);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  closeBtn.addEventListener("click", () => close());
  document.addEventListener("keydown", onKeyDown);
  window.addEventListener("popstate", onPopState);

  requestAnimationFrame(() => {
    backdrop.classList.add("is-open");
    closeBtn.focus();
  });

  function close(fromHistory = false) {
    if (closed) return;
    closed = true;
    activeClose = null;
    document.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("popstate", onPopState);
    htmlEl.style.overflow = "";

    if (pushedState && !fromHistory) {
      pushedState = false;
      try {
        history.back();
      } catch (_) {}
    }

    backdrop.classList.remove("is-open");
    const finalize = () => {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      if (previousFocus && typeof previousFocus.focus === "function") {
        try {
          previousFocus.focus();
        } catch (_) {}
      }
      if (typeof onClose === "function") {
        try {
          onClose();
        } catch (_) {}
      }
    };
    setTimeout(finalize, 180);
  }

  activeClose = close;
  return { close: () => close(false) };
}