"use client";
import { useState } from "react";

/** Copies the article URL (or opens the device share sheet when available). Falls back to plain links. */
export function ShareLink({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // user cancelled or clipboard blocked: nothing to do
    }
  };
  const enc = encodeURIComponent;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-muted">Share</span>
      <button type="button" onClick={share} className="rounded-md border border-line px-3 py-1.5 hover:border-accent">
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`} rel="noopener noreferrer" target="_blank" className="text-accent underline underline-offset-4">
        LinkedIn
      </a>
      <a href={`https://x.com/intent/post?url=${enc(url)}&text=${enc(title)}`} rel="noopener noreferrer" target="_blank" className="text-accent underline underline-offset-4">
        X
      </a>
      <span aria-live="polite" className="sr-only">{copied ? "Link copied to clipboard" : ""}</span>
    </div>
  );
}
