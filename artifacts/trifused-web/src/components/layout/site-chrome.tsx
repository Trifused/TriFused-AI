import { Award } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LanguageSwitcher } from "@/components/ui/language-switcher";

/** True when the app is served on vibe2a.com (or a vibe2a preview host). */
export function isVibe2ADomain(): boolean {
  return typeof window !== "undefined" && window.location.hostname.includes("vibe2a");
}

/** Vibe2A header, matching the one on the vibe2a.com home page. */
export function Vibe2ANavbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2.5" data-testid="link-vibe2a-home">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-cyan-500 flex items-center justify-center">
            <Award className="w-5 h-5 text-slate-900" />
          </div>
          <span className="text-xl font-bold text-white">Vibe2A</span>
          <span className="text-xs font-medium text-slate-400">by TriFused</span>
        </a>
        <div className="flex items-center gap-4">
          <a href="/vibe2a/docs" className="text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors" data-testid="link-vibe2a-docs-nav">
            Docs
          </a>
          <LanguageSwitcher />
          <a
            href="/"
            className="rounded-md bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 px-4 py-2 text-sm font-semibold text-slate-900"
            data-testid="link-vibe2a-grade-nav"
          >
            Grade a site
          </a>
        </div>
      </div>
    </nav>
  );
}

/** Vibe2A footer, matching the one on the vibe2a.com home page. */
export function Vibe2AFooter() {
  return (
    <footer className="border-t border-white/5 py-8">
      <div className="container mx-auto px-4 text-center text-slate-500 text-sm">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Award className="w-4 h-4 text-cyan-400" />
          <span className="text-slate-300 font-medium">Vibe2A</span>
          <span className="text-slate-600">by</span>
          <a href="https://trifused.com" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors">
            TriFused
          </a>
        </div>
        <p>&copy; {new Date().getFullYear()} Vibe2A. Free website report cards for a clearer path forward.</p>
        <div className="mt-4 flex justify-center gap-6">
          <a href="/terms" className="hover:text-white transition-colors">Terms & Conditions</a>
          <a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a>
        </div>
      </div>
    </footer>
  );
}

/** TriFused navbar on trifused.com, Vibe2A navbar on vibe2a.com. */
export function SiteNavbar() {
  return isVibe2ADomain() ? <Vibe2ANavbar /> : <Navbar />;
}

/** TriFused footer on trifused.com, Vibe2A footer on vibe2a.com. */
export function SiteFooter() {
  return isVibe2ADomain() ? <Vibe2AFooter /> : <Footer />;
}
