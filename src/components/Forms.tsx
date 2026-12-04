"use client";
import { FormEvent, useId, useRef, useState } from "react";
import { LEAD_FORMS, type LeadForm } from "@/lib/emails";
import { SERVICE_OPTIONS } from "@/lib/site";

const input = "w-full rounded-md border border-line bg-surface-2 px-3.5 py-3 text-base sm:text-sm focus:border-violet";
const label = "mb-1 block text-sm font-medium";

export function SimpleForm({ form, messageLabel = "Message", done = "Thank you. We have received your message and will reply by email." }: { form: LeadForm; messageLabel?: string; done?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const formId = useId();
  const submitting = useRef(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState("sending");
    try {
      const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ form, ...data }) });
      const j = await r.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!r.ok || !j?.ok) throw new Error(j?.error ?? "Something went wrong");
      setState("done");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Error");
      setState("error");
      submitting.current = false;
    }
  }
  if (state === "done") return <p role="status" aria-live="polite" className="rounded-lg border border-accent/40 bg-surface-2 p-6">{done}</p>;
  const recipient = LEAD_FORMS[form].recipient;
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor={`${formId}-name`} className={label}>Name *</label><input id={`${formId}-name`} name="name" autoComplete="name" maxLength={200} required className={input} /></div>
        <div><label htmlFor={`${formId}-email`} className={label}>Email *</label><input id={`${formId}-email`} name="email" type="email" autoComplete="email" maxLength={254} required className={input} /></div>
      </div>
      {(form === "start-project" || form === "support") && (
        <div>
          <label htmlFor={`${formId}-service`} className={label}>{form === "support" ? "Affected service" : "Service of interest"}</label>
          <select id={`${formId}-service`} name="service" className={input} defaultValue="">
            <option value="">Select a service (optional)</option>
            {SERVICE_OPTIONS.map((service) => <option key={service} value={service}>{service}</option>)}
          </select>
        </div>
      )}
      <div><label htmlFor={`${formId}-message`} className={label}>{messageLabel} *</label><textarea id={`${formId}-message`} name="message" maxLength={4_000} required rows={5} className={input} /></div>
      <p className="text-xs text-muted">We use this only to respond to you. See our Privacy Policy. Please do not include confidential or sensitive data.</p>
      {state === "error" && <p role="alert" className="text-sm text-red-600">{msg} Email <a href={`mailto:${recipient}`} className="underline">{recipient}</a> if you need help.</p>}
      <button disabled={state === "sending"} className="rounded-md bg-[#5b3df0] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">{state === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
