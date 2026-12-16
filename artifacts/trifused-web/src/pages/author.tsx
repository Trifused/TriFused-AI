import { useEffect } from "react";
import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react";
import { Link } from "wouter";

const AUTHORED_DOCS = [
  { href: "/docs", title: "Vibe2A Quick Start" },
  { href: "/docs/claude-code", title: "Claude Code & MCP Setup" },
  { href: "/docs/cli", title: "CLI Command Reference" },
  { href: "/docs/api", title: "Public Grading API Reference" },
  { href: "/docs/report-guide", title: "Report & Category Guide" },
  { href: "/docs/github-action", title: "GitHub Action Guide" },
  { href: "/docs/platforms", title: "Replit, Vercel & Netlify Guides" },
  { href: "/docs/troubleshooting", title: "Troubleshooting Vibe2A" },
];

export default function Author() {
  useEffect(() => {
    document.title = "Lawrence Billinghurst — Author | Vibe2A by TriFused";
  }, []);

  return (
    <main className="min-h-screen bg-[#020617] text-slate-200 px-6 py-16">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/docs"
          className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Vibe2A Docs
        </Link>

        <h1 className="text-4xl font-bold text-white mb-4">
          Lawrence Billinghurst
        </h1>
        <p className="text-lg text-slate-300 leading-relaxed mb-8">
          Lawrence Billinghurst is the founder and principal engineer at
          TriFused, where he designs and builds Vibe2A, the TriFused MCP server,
          and AI-native web security and SEO tooling.
        </p>

        <section className="rounded-xl border border-white/10 bg-slate-900/60 p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-3">
            Experience &amp; Focus
          </h2>
          <p className="text-slate-300 leading-relaxed mb-4">
            Lawrence leads engineering and research at TriFused across
            cybersecurity hardening, autonomous cloud infrastructure, technical
            SEO, and AI crawler discoverability. He authored the Vibe2A grading
            engine, the zero-dependency npm CLI, the Model Context Protocol
            (MCP) tools for Claude Code, and the technical documentation on
            vibe2a.com.
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <a
              href="https://github.com/Trifused"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-cyan-400 hover:underline"
            >
              GitHub <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://www.linkedin.com/company/trifused"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-cyan-400 hover:underline"
            >
              LinkedIn <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://www.youtube.com/@TriFused"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-cyan-400 hover:underline"
            >
              YouTube <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://trifused.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-cyan-400 hover:underline"
            >
              TriFused <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-slate-900/40 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-semibold text-white">
              Guides by Lawrence Billinghurst
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm">
            {AUTHORED_DOCS.map((doc) => (
              <li key={doc.href}>
                <a
                  href={doc.href}
                  className="text-cyan-400 hover:text-cyan-300 underline"
                >
                  {doc.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
