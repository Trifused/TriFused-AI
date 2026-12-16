import { useEffect } from "react";

const scanDimensions = [
  "SEO",
  "Security",
  "Performance",
  "Keywords",
  "Accessibility",
  "Email auth",
  "Mobile",
  "AI readiness",
];

const promoIncludes = [
  "Full 8-dimension site scans for 12 months",
  "Scheduled monthly reports (email + archive)",
  "Trend view: improved, unchanged, worse",
  "Security and email-auth watch (HTTPS, headers, SPF / DKIM / DMARC)",
  "Core Web Vitals and AI-crawler visibility notes",
];

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 space-y-2.5 pl-5 text-sm leading-6 text-slate-300 marker:text-emerald-300">
      {items.map((item) => (
        <li key={item} className="pl-1">
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function Vibe2ACampaign() {
  useEffect(() => {
    document.getElementById("seo-prerender-campaign")?.remove();

    const originalTitle = document.title;
    const originalDescription = document
      .querySelector('meta[name="description"]')
      ?.getAttribute("content");

    document.title = "Vibe2A — 1-Year Site Scan & Scheduled Reporting";
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute(
      "content",
      "One year of Vibe2A site scans plus scheduled reports. SEO, security, performance, and AI readiness tracked over time.",
    );

    return () => {
      document.title = originalTitle;
      if (description && originalDescription) {
        description.setAttribute("content", originalDescription);
      }
    };
  }, []);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#0b1020] text-[#eef2ff]">
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
        <header className="flex items-center justify-between gap-4">
          <a
            href="https://vibe2a.com"
            className="font-heading text-sm font-bold tracking-[0.14em] text-white transition-colors hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1020]"
          >
            VIBE<span className="text-emerald-300">2A</span>
          </a>
          <span className="rounded-full border border-emerald-400/40 bg-emerald-950/50 px-3 py-1.5 text-xs font-medium text-emerald-300">
            1-year campaign
          </span>
        </header>

        <section className="max-w-3xl pb-12 pt-16 sm:pb-16 sm:pt-20" aria-labelledby="campaign-title">
          <h1
            id="campaign-title"
            className="font-heading text-[clamp(2.5rem,8vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.045em] text-white"
          >
            Site scan.
            <br />
            Scheduled reporting.
            <br />
            <span className="text-emerald-300">One year.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
            Vibe2A 1-Year Reporting is a 12-month website monitoring plan that
            grades your site for SEO, security, performance, and AI readiness —
            then delivers the same report on a schedule so you can see what
            improved and what slipped.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="/api/checkout/vibe2a-year"
              className="rounded-xl bg-emerald-300 px-5 py-3 font-semibold text-[#062016] shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1020]"
              data-testid="button-vibe2a-year-checkout"
            >
              Get 1 year — $12.67
            </a>
            <a
              href="https://vibe2a.com"
              className="rounded-xl border border-[#33415f] px-5 py-3 font-semibold text-white transition hover:border-slate-400 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1020]"
            >
              Run a free scan
            </a>
            <a
              href="#includes"
              className="rounded-xl border border-[#33415f] px-5 py-3 font-semibold text-white transition hover:border-slate-400 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1020]"
            >
              See what&apos;s included
            </a>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2" aria-label="Campaign pillars">
          <article className="rounded-2xl border border-[#2a3854] bg-[#141b2e] p-6">
            <h2 className="font-heading text-xl font-semibold text-white">Site scan</h2>
            <p className="mt-2 text-slate-400">On-demand full scans for 12 months.</p>
            <BulletList
              items={[
                "Letter grade + 8 dimension scores",
                "Actionable fix list on every scan",
                "Score history after you ship changes",
              ]}
            />
          </article>
          <article className="rounded-2xl border border-[#2a3854] bg-[#141b2e] p-6">
            <h2 className="font-heading text-xl font-semibold text-white">Scheduled reporting</h2>
            <p className="mt-2 text-slate-400">Monthly reports delivered to your inbox.</p>
            <BulletList
              items={[
                "Current grade vs last period",
                "New issues and regressions",
                "Open fix list, ranked",
              ]}
            />
          </article>
        </section>

        <section className="mt-4 rounded-2xl border border-[#2a3854] bg-[#141b2e] p-6" aria-labelledby="dimensions-title">
          <h2 id="dimensions-title" className="font-heading text-xl font-semibold text-white">
            Every scan checks
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {scanDimensions.map((dimension) => (
              <span
                key={dimension}
                className="rounded-full border border-[#344a70] bg-[#1b2744] px-3 py-1.5 text-xs font-medium text-blue-100"
              >
                {dimension}
              </span>
            ))}
          </div>
        </section>

        <section
          id="includes"
          className="mt-4 scroll-mt-6 rounded-2xl border border-[#2a3854] bg-[#141b2e] p-6"
          aria-labelledby="includes-title"
        >
          <h2 id="includes-title" className="font-heading text-xl font-semibold text-white">
            1-year promo includes
          </h2>
          <BulletList items={promoIncludes} />
        </section>

        <footer className="mt-12 border-t border-[#243049] pt-6 text-sm leading-6 text-slate-400">
          A TriFused campaign page for{" "}
          <a
            href="https://vibe2a.com"
            className="text-sky-300 underline decoration-sky-300/40 underline-offset-4 transition hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            vibe2a.com
          </a>
          . Free one-off grader stays free. This page is the 1-year scan +
          reporting offer.
        </footer>
      </div>
    </main>
  );
}