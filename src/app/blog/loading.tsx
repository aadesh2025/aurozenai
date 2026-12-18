import { Container } from "@/components/ui";

/** Shown while the listing loads. */
export default function Loading() {
  return (
    <Container className="pb-20 pt-36" >
      <div role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">Loading articles…</span>
        <div className="h-14 w-60 animate-pulse rounded-lg bg-surface-2" />
        <div className="mt-6 h-5 w-full max-w-xl animate-pulse rounded bg-surface-2" />
        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card overflow-hidden bg-surface-2">
              <div className="aspect-[16/9] animate-pulse bg-surface" />
              <div className="space-y-3 p-6">
                <div className="h-3 w-24 animate-pulse rounded bg-surface" />
                <div className="h-5 w-4/5 animate-pulse rounded bg-surface" />
                <div className="h-4 w-full animate-pulse rounded bg-surface" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}
