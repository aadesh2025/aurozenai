"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type PaletteComponent = typeof import("./CommandPalette").CommandPalette;

export function CommandPaletteHost() {
  const [open, setOpen] = useState(false);
  const [Palette, setPalette] = useState<PaletteComponent | null>(null);
  const loaded = useRef(false);
  const loading = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  const openPalette = useCallback(() => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
    if (loaded.current || loading.current) return;
    loading.current = true;
    import("./CommandPalette")
      .then(({ CommandPalette }) => {
        loaded.current = true;
        setPalette(() => CommandPalette);
      })
      .catch((error: unknown) => {
        loading.current = false;
        setOpen(false);
        console.error("[command-palette] failed to load", error);
      });
  }, []);

  const closePalette = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => returnFocus.current?.focus());
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) closePalette();
        else openPalette();
      } else if (event.key === "Escape" && open) {
        closePalette();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("aurozen:palette", openPalette);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("aurozen:palette", openPalette);
    };
  }, [closePalette, open, openPalette]);

  return open && Palette ? <Palette onClose={closePalette} /> : null;
}
