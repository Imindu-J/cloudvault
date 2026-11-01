export default function VaultMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 5 57 19v26L32 59 7 45V19L32 5Z" stroke="currentColor" strokeWidth="2" />
      <path d="m7 19 25 14 25-14M32 33v26M19 26V19l13-7 13 7v7M19 39l13 8 13-8" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
