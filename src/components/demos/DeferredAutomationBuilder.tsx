"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const AutomationBuilder = dynamic(
  () => import("./AutomationBuilder").then((module) => module.AutomationBuilder),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-[32rem] place-items-center rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted" role="status">
        Loading the interactive workflow demo…
      </div>
    ),
  },
);

export function DeferredAutomationBuilder() {
  const container = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    if (typeof Reflect.get(window, "IntersectionObserver") !== "function") {
      const timeout = window.setTimeout(() => setShouldLoad(true), 0);
      return () => window.clearTimeout(timeout);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className="min-h-[32rem]">
      {shouldLoad ? (
        <AutomationBuilder />
      ) : (
        <div className="grid min-h-[32rem] place-items-center rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted" aria-hidden="true">
          The interactive workflow demo loads as you reach it.
        </div>
      )}
    </div>
  );
}
