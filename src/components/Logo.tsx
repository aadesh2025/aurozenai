import Image from "next/image";

// Brand mark: chrome "A" tile (public/logo-mark.png, generated from the favicon).
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      width={size}
      height={size}
      aria-hidden
      style={{ borderRadius: Math.round(size * 0.24) }}
      className="shrink-0 select-none"
    />
  );
}

export function Logo({ size = 30, wordmark = true }: { size?: number; wordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <LogoMark size={size} />
      {wordmark && (
        <span className="font-ui text-[15px] font-medium uppercase tracking-[0.28em]">
          Aurozen <span className="opacity-50">AI</span>
        </span>
      )}
    </span>
  );
}
