import { useEffect } from "react";
import { Mail, Globe, MessageSquare, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function Contact() {
  const isVibe2A =
    typeof window !== "undefined" &&
    window.location.hostname.toLowerCase().includes("vibe2a");

  useEffect(() => {
    document.title = isVibe2A
      ? "Contact Vibe2A & TriFused Support | Vibe2A"
      : "Contact TriFused | AI-Native Technology Services";
  }, [isVibe2A]);

  return (
    <main className="min-h-screen bg-[#020617] text-slate-200 px-6 py-16">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {isVibe2A ? "Vibe2A" : "TriFused"}
        </Link>

        <h1 className="text-4xl font-bold text-white mb-4">
          Contact {isVibe2A ? "Vibe2A by TriFused" : "TriFused"}
        </h1>
        <p className="text-lg text-slate-300 leading-relaxed mb-10">
          Vibe2A Support is the direct contact channel for TriFused, the team
          that builds and operates the Vibe2A website grader, public API, CLI,
          and MCP server. Reach us by email for technical support, API keys, or
          audit inquiries.
        </p>

        <div className="grid sm:grid-cols-2 gap-6 mb-10">
          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
            <div className="flex items-center gap-3 mb-3">
              <Mail className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-semibold text-white">General Inquiries</h2>
            </div>
            <p className="text-sm text-slate-400 mb-4">
              Questions about Vibe2A, partnerships, scheduled reporting, or
              TriFused engineering services.
            </p>
            <a
              href="mailto:hello@trifused.com"
              className="text-cyan-400 hover:text-cyan-300 font-medium underline"
            >
              hello@trifused.com
            </a>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
            <div className="flex items-center gap-3 mb-3">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-semibold text-white">Technical Support</h2>
            </div>
            <p className="text-sm text-slate-400 mb-4">
              Help with CLI scans, MCP integration, rate limits, report scoring,
              or account billing.
            </p>
            <a
              href="mailto:support@trifused.com"
              className="text-emerald-400 hover:text-emerald-300 font-medium underline"
            >
              support@trifused.com
            </a>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-900/40 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Globe className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">Company &amp; Profiles</h2>
          </div>
          <p className="text-sm text-slate-400 mb-4">
            Vibe2A is built and maintained by TriFused. You can also submit a
            project inquiry through the contact form on trifused.com.
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <a href="https://trifused.com/#contact" className="text-cyan-400 hover:underline">
              TriFused Contact Form
            </a>
            <a href="https://github.com/Trifused" className="text-slate-300 hover:text-white underline">
              GitHub
            </a>
            <a href="https://www.linkedin.com/company/trifused" className="text-slate-300 hover:text-white underline">
              LinkedIn
            </a>
            <a href="https://www.youtube.com/@TriFused" className="text-slate-300 hover:text-white underline">
              YouTube
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
