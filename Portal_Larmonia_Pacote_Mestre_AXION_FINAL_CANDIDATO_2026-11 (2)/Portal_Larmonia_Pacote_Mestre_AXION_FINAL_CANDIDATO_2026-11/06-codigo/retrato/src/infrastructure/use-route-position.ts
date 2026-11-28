"use client";
import { useEffect } from "react";
export function useRoutePosition(url: string) {
  useEffect(() => {
    const key = "larmonia-position:" + url;
    let restoring = true;
    let stopped = false;
    let saved = 0;
    try {
      saved = Number(sessionStorage.getItem(key) || 0);
    } catch {}
    const remember = () => {
      if (!restoring)
        try {
          sessionStorage.setItem(key, String(window.scrollY));
        } catch {}
    };
    const restore = () => {
      if (stopped) return;
      window.scrollTo({ top: saved, behavior: "instant" });
    };
    const finish = () => {
      restoring = false;
      stopped = true;
      observer.disconnect();
    };
    const observer = new ResizeObserver(restore);
    observer.observe(document.body);
    const frame = requestAnimationFrame(() => requestAnimationFrame(restore));
    const timer = setTimeout(finish, 600);
    const leave = () => {
      finish();
      remember();
    };
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("wheel", finish, { passive: true });
    window.addEventListener("touchstart", finish, { passive: true });
    document.addEventListener("click", leave, true);
    document.addEventListener("keydown", finish);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("scroll", remember);
      window.removeEventListener("wheel", finish);
      window.removeEventListener("touchstart", finish);
      document.removeEventListener("click", leave, true);
      document.removeEventListener("keydown", finish);
    };
  }, [url]);
}
