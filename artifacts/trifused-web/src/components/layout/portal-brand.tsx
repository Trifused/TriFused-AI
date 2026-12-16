import { Award } from "lucide-react";

export function isVibe2ABrandHost(): boolean {
  if (typeof window === "undefined") return false;
  const hostname = window.location.hostname.toLowerCase();
  if (hostname.includes("vibe2a")) return true;
  return hostname.endsWith(".replit.dev") &&
    (window.location.pathname === "/vibe2a" || window.location.pathname.startsWith("/vibe2a/"));
}

export function PortalBrand({ onClick }: { onClick: () => void }) {
  const isVibe2A = isVibe2ABrandHost();

  if (isVibe2A) {
    return (
      <button
        onClick={onClick}
        className="flex items-center gap-2 text-left group"
        data-testid="button-portal-brand"
      >
        <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center shrink-0">
          <Award className="w-4 h-4 text-slate-950" />
        </span>
        <span className="text-lg md:text-xl font-bold font-heading text-white group-hover:text-emerald-300 transition-colors">
          Vibe2A
        </span>
        <span className="text-xs text-muted-foreground hidden sm:inline">
          by TriFused
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className="text-lg md:text-xl font-bold font-heading text-white"
      data-testid="button-portal-brand"
    >
      TriFused
    </button>
  );
}
