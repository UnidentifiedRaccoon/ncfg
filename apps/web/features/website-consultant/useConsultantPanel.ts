"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import styles from "./consultant-panel.module.css";

const mobileQuery = "(max-width: 767px)";
const historyKey = "ncfgConsultantOpenAt";
const visibilityEvent = "ncfg-consultant-visibility";
const serverFalse = () => false;

function readOpen() {
  return window.history.state?.[historyKey] === window.location.href;
}

function subscribeVisibility(callback: () => void) {
  window.addEventListener(visibilityEvent, callback);
  window.addEventListener("popstate", callback);
  window.addEventListener("pageshow", callback);
  return () => {
    window.removeEventListener(visibilityEvent, callback);
    window.removeEventListener("popstate", callback);
    window.removeEventListener("pageshow", callback);
  };
}

function subscribeViewport(callback: () => void) {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function lockMobilePage(dialog: HTMLDialogElement) {
  const { scrollX, scrollY, visualViewport } = window;
  const root = document.documentElement;
  root.style.setProperty("--consultant-scroll-top", `-${scrollY}px`);
  root.classList.add(styles.scrollLock);

  function updateViewport() {
    if (!visualViewport) return;
    dialog.style.setProperty("--consultant-viewport", `${visualViewport.height}px`);
    dialog.style.setProperty("--consultant-top", `${visualViewport.offsetTop}px`);
  }

  updateViewport();
  visualViewport?.addEventListener("resize", updateViewport);
  visualViewport?.addEventListener("scroll", updateViewport);
  return () => {
    visualViewport?.removeEventListener("resize", updateViewport);
    visualViewport?.removeEventListener("scroll", updateViewport);
    dialog.style.removeProperty("--consultant-viewport");
    dialog.style.removeProperty("--consultant-top");
    root.classList.remove(styles.scrollLock);
    root.style.removeProperty("--consultant-scroll-top");
    window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
  };
}

export function useConsultantPanel() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const goingBack = useRef(false);
  const open = useSyncExternalStore(subscribeVisibility, readOpen, serverFalse);
  const mobile = useSyncExternalStore(subscribeViewport, () => window.matchMedia(mobileQuery).matches, serverFalse);

  const showPanel = useCallback(() => {
    if (readOpen()) return;
    window.history.pushState({ ...window.history.state, [historyKey]: window.location.href }, "");
    window.dispatchEvent(new Event(visibilityEvent));
  }, []);

  const closePanel = useCallback(() => {
    if (!readOpen() || goingBack.current) return;
    goingBack.current = true;
    window.history.back();
  }, []);

  useLayoutEffect(() => {
    goingBack.current = false;
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    const launcher = launcherRef.current;
    const unlock = mobile ? lockMobilePage(dialog) : undefined;
    if (mobile) dialog.showModal();
    else dialog.show();
    return () => {
      dialog.close();
      unlock?.();
      launcher?.focus({ preventScroll: true });
    };
  }, [open, mobile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        closePanel();
      }
    };
    const onOutside = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !dialogRef.current?.contains(target)) {
        // Follow outside links normally. Back from the destination restores the open panel.
        if (target instanceof Element && target.closest("a[href], [data-consultant-preview]")) return;
        closePanel();
      }
    };
    document.addEventListener("keydown", onKey);
    if (!mobile) document.addEventListener("pointerdown", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
    };
  }, [open, mobile, closePanel]);

  return { open, mobile, dialogRef, launcherRef, showPanel, closePanel };
}
