import Image from "next/image";

// Brand mark: circular chrome "A" (public/logo-mark.png, generated from the favicon).
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      width={size}
      height={size}
      aria-hidden
      className="shrink-0 select-none rounded-full"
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
