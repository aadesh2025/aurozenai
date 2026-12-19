"use client";
import { FormEvent, useId, useRef, useState } from "react";

const input = "w-full rounded-md border border-line bg-surface-2 px-3.5 py-3 text-base sm:text-sm focus:border-violet";

type Params = { client_id: string; redirect_uri: string; response_type: string; code_challenge: string; code_challenge_method: string; state: string | null };

/**
 * Asks the owner for the admin token and sends it to /api/oauth/approve.
 * The browser is then sent on with window.location, not a form post, because the site's
 * Content-Security-Policy form-action rule would block a form that redirects to another site.
 */
export function ApproveConnection({ params, clientName, redirectHost }: { params: Params; clientName: string; redirectHost: string }) {
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const busy = useRef(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const passcode = String(new FormData(e.currentTarget).get("passcode") ?? "");
    setState("sending");
    setError("");
    try {
      const r = await fetch("/api/oauth/approve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...params, passcode }),
      });
      const j = (await r.json().catch(() => null)) as { redirect?: string; error?: { message?: string } } | null;
      if (!r.ok || !j?.redirect) throw new Error(r.status === 401 ? "That token is not correct." : (j?.error?.message ?? "Something went wrong. Try again."));
      setState("done");
      window.location.assign(j.redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setState("idle");
      busy.current = false;
    }
  }

  if (state === "done") return <p role="status" aria-live="polite" className="rounded-lg border border-accent/40 bg-surface-2 p-6">Approved. Taking you back to {clientName}…</p>;
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="text-sm text-muted">
        <strong className="text-fg">{clientName}</strong> wants to connect to the AUROZEN AI blog and create, edit, publish and delete articles. After you approve, it returns to <strong className="text-fg">{redirectHost}</strong>.
      </p>
      <div>
        <label htmlFor={id} className="mb-1 block text-sm font-medium">Admin token</label>
        <input id={id} name="passcode" type="password" autoComplete="off" required maxLength={1024} className={input} aria-describedby={`${id}-help`} />
        <p id={`${id}-help`} className="mt-1 text-xs text-muted">The same secret you use for the publishing API (INSIGHTS_ADMIN_TOKEN). Only approve connections you started yourself.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="rounded-md bg-violet px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
        {state === "sending" ? "Checking…" : "Approve connection"}
      </button>
    </form>
  );
}
