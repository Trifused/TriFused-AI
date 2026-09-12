import * as cheerio from 'cheerio';

export interface Vibe2AStats {
  scanCount: number;
  avgLift: number;
  avgFixes: number;
}

export interface ProductPageMeta {
  id: string;
  name: string;
  description?: string | null;
  image?: string | null;
  price?: {
    unitAmount: number;
    currency: string;
    interval?: string | null;
  } | null;
}

export function selectProductImage(
  metadata: Record<string, unknown> | null | undefined,
  images: unknown,
): string | null {
  const metadataImage = metadata?.image_url;
  if (typeof metadataImage === 'string' && metadataImage.trim()) {
    return metadataImage;
  }

  if (Array.isArray(images)) {
    const nativeImage = images.find((image) => typeof image === 'string' && image.trim());
    return typeof nativeImage === 'string' ? nativeImage : null;
  }

  return null;
}

export const routeMetaTags: Record<string, { title: string; description: string; image?: string }> = {
  '/grader': {
    title: 'Free Website Grader | TriFused',
    description: 'Free website grader analyzing 17+ metrics: Core Web Vitals, security, SEO, accessibility & email security. Get actionable improvement tips in 30 seconds.',
  },
  '/report': {
    title: 'Website Grade Report | TriFused',
    description: 'View your website grade report with detailed SEO, security, performance, and accessibility analysis.',
  },
  '/vibe2a': {
    title: 'Vibe2A | Free Website Grader — SEO, Security & AI Readiness Score',
    description: 'Free website SEO grader with AI readiness score. Get your site health, performance grade, security audit & actionable improvement fixes in 30 seconds.',
    image: '/vibe2a-og-image.jpg',
  },
  '/1year': {
    title: 'Vibe2A — 1-Year Site Scan & Scheduled Reporting',
    description: 'One year of Vibe2A site scans plus scheduled reports. SEO, security, performance, and AI readiness tracked over time.',
  },
};

// ─── Vibe2A static prerender ─────────────────────────────────────────────────

function buildVibe2AStaticHtml(stats: Vibe2AStats): string {
  const { scanCount, avgLift, avgFixes } = stats;

  const features = [
    { title: 'SEO Analysis',    headline: 'On-page optimization score',         desc: 'Meta tags, headings, structured data, sitemap, and indexability checks.' },
    { title: 'Security Check',  headline: 'HTTPS, headers & vulnerabilities',    desc: 'SSL/TLS grade, security headers, mixed content, and exposure risks.' },
    { title: 'Performance',     headline: 'Core Web Vitals grade',               desc: 'Lighthouse scores, load time, LCP, FID, CLS, and resource efficiency.' },
    { title: 'Keywords',        headline: 'Content & keyword signals',           desc: 'Keyword density, semantic relevance, and content quality indicators.' },
    { title: 'Accessibility',   headline: 'WCAG compliance score',               desc: 'Alt text, ARIA labels, color contrast, keyboard navigation, and ADA readiness.' },
    { title: 'Email Security',  headline: 'DMARC, DKIM & SPF',                  desc: 'Email authentication records that protect your domain from spoofing.' },
    { title: 'Mobile Ready',    headline: 'Responsive design check',             desc: 'Viewport, touch targets, font sizes, and mobile-first rendering.' },
    { title: 'AI Readiness',    headline: 'LLM discoverability score',           desc: 'How visible your site is to AI crawlers like GPT, Claude, and Perplexity.' },
  ];

  const featuresHtml = features.map((f) =>
    `<article style="padding:24px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
      <h3 style="font-size:1.125rem;font-weight:600;color:#ffffff;margin:0 0 4px;">${f.title}</h3>
      <p style="font-size:0.875rem;color:#22d3ee;margin:0 0 8px;">${f.headline}</p>
      <p style="font-size:0.875rem;color:#94a3b8;margin:0;line-height:1.5;">${f.desc}</p>
    </article>`
  ).join('\n');

  return `<noscript><div style="font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:20px;color:#0f172a;background:#f8fafc;">
  <h1>Vibe2A — See How Your Website Scores</h1>
  <p>Get a free website report card for SEO, security, performance, accessibility, and AI readiness — with clear next steps in under 30 seconds.</p>
  <ul>
    <li>+${avgLift} point average score lift for returning users</li>
    <li>${scanCount}+ sites graded</li>
    <li>${avgFixes}+ actionable fixes per scan on average</li>
  </ul>
  <h2>What Vibe2A Checks</h2>
  <ul>
    <li>SEO Analysis — meta tags, headings, structured data, sitemap</li>
    <li>Security Check — HTTPS, security headers, exposure risks</li>
    <li>Performance — Core Web Vitals, Lighthouse, load time</li>
    <li>Keywords — keyword density and content quality</li>
    <li>Accessibility — WCAG compliance, ARIA, color contrast</li>
    <li>Email Security — DMARC, DKIM, SPF records</li>
    <li>Mobile Ready — viewport, touch targets, responsive layout</li>
    <li>AI Readiness — LLM discoverability for ChatGPT, Claude, Perplexity</li>
  </ul>
  <p><a href="/vibe2a">Grade My Website Free</a> | <a href="/sitemap.xml">Sitemap</a></p>
  <p>Please enable JavaScript for the full interactive experience.</p>
</div></noscript>
<div id="seo-prerender" style="position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:linear-gradient(135deg,#020617,#0f172a,#020617);overflow-y:auto;font-family:system-ui,-apple-system,BlinkMacSystemFont,sans-serif;color:#ffffff;">
  <nav style="background:rgba(2,6,23,0.85);border-bottom:1px solid rgba(255,255,255,0.06);padding:0 1.5rem;height:64px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:50;backdrop-filter:blur(12px);">
    <span style="font-size:1.25rem;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">Vibe2A</span>
    <a href="/api/login?source=vibe2a&amp;returnTo=/portal/dashboard" style="background:linear-gradient(90deg,#22c55e,#06b6d4);color:#0f172a;font-weight:600;padding:10px 18px;border-radius:8px;text-decoration:none;font-size:0.875rem;display:inline-block;">Free Account</a>
  </nav>

  <main id="main-content" style="max-width:896px;margin:0 auto;padding:80px 1.5rem 80px;">

    <section style="text-align:center;margin-bottom:64px;">
      <div style="display:inline-flex;align-items:center;gap:8px;padding:8px 18px;border-radius:9999px;background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.25);color:#4ade80;font-size:0.875rem;font-weight:500;margin-bottom:24px;">
         Vibe2A Free Website Report Card
      </div>

      <h1 style="font-size:clamp(2rem,6vw,3.75rem);font-weight:800;color:#ffffff;margin:0 0 20px;line-height:1.1;letter-spacing:-0.03em;">
         See How Your Website
        <span style="display:block;background:linear-gradient(90deg,#4ade80,#22d3ee,#60a5fa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">
           Scores — Free with Vibe2A
        </span>
      </h1>

      <p style="font-size:1.125rem;color:#94a3b8;max-width:640px;margin:0 auto 36px;line-height:1.7;">
         Vibe2A gives you a clear website report card for SEO, security, performance, and AI readiness, plus an actionable checklist in 30 seconds. Free. No signup required.
      </p>

      <form action="/vibe2a" method="GET" style="max-width:640px;margin:0 auto 40px;">
        <div style="display:flex;gap:10px;padding:8px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <input type="url" name="url" placeholder="Enter your website URL — e.g. yourdomain.com"
            style="flex:1;padding:0 16px;height:56px;background:transparent;border:none;color:#ffffff;font-size:1rem;outline:none;min-width:0;"
            aria-label="Website URL to grade" />
          <button type="submit" style="height:56px;padding:0 28px;background:linear-gradient(90deg,#22c55e,#06b6d4);color:#0f172a;font-weight:700;font-size:1rem;border:none;border-radius:12px;cursor:pointer;white-space:nowrap;flex-shrink:0;">
             Analyze Site
          </button>
        </div>
      </form>

      <!-- Stats: outcome → proof → process -->
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin-bottom:16px;">
        <div style="display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);">
          <span style="color:#4ade80;font-weight:700;">+${avgLift}</span>
          <span style="color:#64748b;font-size:0.875rem;">Avg Score Lift</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);">
          <span style="color:#22d3ee;font-weight:700;">${scanCount}+</span>
          <span style="color:#64748b;font-size:0.875rem;">Sites Graded</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);">
          <span style="color:#a78bfa;font-weight:700;">${avgFixes}+</span>
          <span style="color:#64748b;font-size:0.875rem;">Fixes Per Scan</span>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;">
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">Lighthouse</span>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">Core Web Vitals</span>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">DMARC</span>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">AI Crawlers</span>
      </div>
    </section>

    <section style="margin-bottom:64px;" aria-label="What Vibe2A analyzes">
      <h2 style="text-align:center;font-size:1.875rem;font-weight:700;color:#ffffff;margin:0 0 12px;">8 Dimensions of Website Health</h2>
      <p style="text-align:center;color:#94a3b8;margin:0 0 40px;line-height:1.6;">Every grade checks these critical factors affecting your ranking, security, and AI discoverability.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:20px;">
        ${featuresHtml}
      </div>
    </section>

    <section style="margin-bottom:64px;" aria-label="Why choose Vibe2A">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;">
        <div style="text-align:center;padding:28px 20px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <div style="font-size:2.5rem;margin-bottom:16px;">&#9889;</div>
          <h3 style="font-size:1.25rem;font-weight:700;color:#ffffff;margin:0 0 10px;">Instant Results</h3>
          <p style="color:#94a3b8;font-size:0.875rem;margin:0;line-height:1.6;">Full website analysis delivered in under 30 seconds. No waiting, no signup required.</p>
        </div>
        <div style="text-align:center;padding:28px 20px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <div style="font-size:2.5rem;margin-bottom:16px;">&#127919;</div>
          <h3 style="font-size:1.25rem;font-weight:700;color:#ffffff;margin:0 0 10px;">Actionable Fixes</h3>
          <p style="color:#94a3b8;font-size:0.875rem;margin:0;line-height:1.6;">Not just a score — every issue comes with a clear explanation and step-by-step fix.</p>
        </div>
        <div style="text-align:center;padding:28px 20px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <div style="font-size:2.5rem;margin-bottom:16px;">&#129302;</div>
          <h3 style="font-size:1.25rem;font-weight:700;color:#ffffff;margin:0 0 10px;">AI-Native Insights</h3>
          <p style="color:#94a3b8;font-size:0.875rem;margin:0;line-height:1.6;">See how AI systems like ChatGPT and Perplexity discover and understand your site.</p>
        </div>
      </div>
    </section>

    <section style="text-align:center;padding:48px 0;" aria-label="Get started">
      <h2 style="font-size:clamp(1.5rem,4vw,2.5rem);font-weight:700;color:#ffffff;margin:0 0 16px;">Ready to Find Out Your Website Score?</h2>
      <p style="font-size:1.125rem;color:#94a3b8;margin:0 0 32px;line-height:1.6;">Join website owners who improved their SEO, security, and AI visibility with Vibe2A.</p>
      <a href="/vibe2a" style="display:inline-flex;align-items:center;gap:8px;background:linear-gradient(90deg,#22c55e,#06b6d4);color:#0f172a;font-weight:700;font-size:1.125rem;padding:16px 36px;border-radius:12px;text-decoration:none;">
        Grade My Website Free &#8594;
      </a>
    </section>

     <section style="text-align:center;padding:32px 0 16px;border-top:1px solid rgba(255,255,255,0.08);" aria-label="TriFused support">
       <p style="color:#22d3ee;font-size:0.875rem;font-weight:600;margin:0 0 12px;">Powered by TriFused</p>
       <h2 style="font-size:clamp(1.35rem,3vw,2rem);font-weight:700;color:#ffffff;margin:0 0 12px;">Want help fixing what you found?</h2>
       <p style="font-size:1rem;color:#94a3b8;max-width:600px;margin:0 auto 20px;line-height:1.6;">Your Vibe2A grade shows you where to start. TriFused can help turn those findings into practical improvements across SEO, security, performance, and AI visibility.</p>
       <a href="https://trifused.com" style="display:inline-flex;align-items:center;gap:8px;color:#67e8f9;font-weight:600;text-decoration:none;">Explore TriFused Services &#8594;</a>
     </section>

  </main>
</div>`;
}

function buildVibe2ACampaignStaticHtml(): string {
  return `<noscript><div style="font-family:system-ui,sans-serif;max-width:880px;margin:40px auto;padding:20px;color:#eef2ff;background:#0b1020;">
  <h1>Site scan. Scheduled reporting. One year.</h1>
  <p>Grade your site for SEO, security, performance, and AI readiness — then get the same report on a schedule so you can see what improved and what slipped.</p>
  <p><a href="https://vibe2a.com">Run a free scan</a> | <a href="#campaign-includes">See what&apos;s included</a></p>
  <h2>Site scan</h2>
  <ul><li>Letter grade + 8 dimension scores</li><li>Actionable fix list on every scan</li><li>Score history after you ship changes</li></ul>
  <h2>Scheduled reporting</h2>
  <ul><li>Current grade vs last period</li><li>New issues and regressions</li><li>Open fix list, ranked</li></ul>
  <h2>Every scan checks</h2>
  <p>SEO, Security, Performance, Keywords, Accessibility, Email auth, Mobile, and AI readiness.</p>
  <h2 id="campaign-includes">1-year promo includes</h2>
  <ul><li>Full 8-dimension site scans for 12 months</li><li>Scheduled monthly reports (email + archive)</li><li>Trend view: improved, unchanged, worse</li><li>Security and email-auth watch (HTTPS, headers, SPF / DKIM / DMARC)</li><li>Core Web Vitals and AI-crawler visibility notes</li></ul>
  <p>A TriFused campaign page for <a href="https://vibe2a.com">vibe2a.com</a>. Free one-off grader stays free. This page is the 1-year scan + reporting offer.</p>
</div></noscript>
<div id="seo-prerender-campaign" style="position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:radial-gradient(1200px 600px at 10% -10%,#1a2748 0%,#0b1020 55%);overflow-y:auto;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#eef2ff;">
  <main style="max-width:880px;margin:0 auto;padding:32px 20px 72px;">
    <header style="display:flex;justify-content:space-between;align-items:center;gap:16px;">
      <a href="https://vibe2a.com" style="font-weight:700;letter-spacing:.14em;color:#fff;text-decoration:none;">VIBE<span style="color:#6ee7b7;">2A</span></a>
      <span style="font-size:12px;color:#6ee7b7;border:1px solid #2f6b55;background:#10261d;padding:6px 10px;border-radius:999px;">1-year campaign</span>
    </header>
    <section style="max-width:720px;padding:64px 0 48px;">
      <h1 style="font-size:clamp(2.5rem,8vw,4.5rem);line-height:1.04;letter-spacing:-.045em;margin:0;color:#fff;">Site scan.<br>Scheduled reporting.<br><span style="color:#6ee7b7;">One year.</span></h1>
      <p style="font-size:1.15rem;line-height:1.75;color:#cbd5e1;max-width:42rem;margin:24px 0 0;">Grade your site for SEO, security, performance, and AI readiness — then get the same report on a schedule so you can see what improved and what slipped.</p>
      <p style="margin:32px 0 0;"><a href="https://vibe2a.com" style="display:inline-block;background:#6ee7b7;color:#062016;padding:12px 18px;border-radius:10px;font-weight:600;text-decoration:none;">Run a free scan</a> <a href="#campaign-includes" style="display:inline-block;color:#eef2ff;border:1px solid #243049;padding:12px 18px;border-radius:10px;font-weight:600;text-decoration:none;margin-left:8px;">See what&apos;s included</a></p>
    </section>
    <section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;">
      <article style="background:#141b2e;border:1px solid #243049;border-radius:14px;padding:18px;"><h2 style="font-size:1.05rem;margin:0 0 8px;">Site scan</h2><p style="color:#9aa7c2;">On-demand full scans for 12 months.</p><ul style="color:#9aa7c2;line-height:1.7;"><li>Letter grade + 8 dimension scores</li><li>Actionable fix list on every scan</li><li>Score history after you ship changes</li></ul></article>
      <article style="background:#141b2e;border:1px solid #243049;border-radius:14px;padding:18px;"><h2 style="font-size:1.05rem;margin:0 0 8px;">Scheduled reporting</h2><p style="color:#9aa7c2;">Monthly reports delivered to your inbox.</p><ul style="color:#9aa7c2;line-height:1.7;"><li>Current grade vs last period</li><li>New issues and regressions</li><li>Open fix list, ranked</li></ul></article>
    </section>
    <section style="margin-top:14px;background:#141b2e;border:1px solid #243049;border-radius:14px;padding:18px;"><h2 style="font-size:1.05rem;margin:0 0 12px;">Every scan checks</h2><p style="color:#cfe0ff;">SEO · Security · Performance · Keywords · Accessibility · Email auth · Mobile · AI readiness</p></section>
    <section id="campaign-includes" style="margin-top:14px;background:#141b2e;border:1px solid #243049;border-radius:14px;padding:18px;"><h2 style="font-size:1.05rem;margin:0 0 8px;">1-year promo includes</h2><ul style="color:#9aa7c2;line-height:1.7;"><li>Full 8-dimension site scans for 12 months</li><li>Scheduled monthly reports (email + archive)</li><li>Trend view: improved, unchanged, worse</li><li>Security and email-auth watch (HTTPS, headers, SPF / DKIM / DMARC)</li><li>Core Web Vitals and AI-crawler visibility notes</li></ul></section>
    <footer style="margin-top:40px;color:#9aa7c2;font-size:13px;">A TriFused campaign page for <a href="https://vibe2a.com" style="color:#60a5fa;">vibe2a.com</a>. Free one-off grader stays free. This page is the 1-year scan + reporting offer.</footer>
  </main>
</div>`;
}

const VIBE2A_JSON_LD = JSON.stringify([
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Vibe2A',
    url: 'https://trifused.com/vibe2a',
    description: 'Free website grader that scores SEO, security, performance, accessibility, email security, mobile readiness, and AI discoverability in under 30 seconds.',
    applicationCategory: 'SEO Tool',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', description: 'Free website grade — no signup required' },
    featureList: [
      'SEO analysis and on-page optimization score',
      'Security audit with HTTPS and header grading',
      'Core Web Vitals and Lighthouse performance score',
      'Keyword density and content quality analysis',
      'WCAG accessibility compliance check',
      'DMARC, DKIM and SPF email security scan',
      'Mobile responsiveness and viewport check',
      'AI readiness and LLM discoverability score',
    ],
    provider: { '@type': 'Organization', name: 'TriFused', url: 'https://trifused.com' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Grade Your Website with Vibe2A',
    description: 'Get a complete website health report including SEO, security, performance, and AI readiness in three steps.',
    totalTime: 'PT1M',
    step: [
      { '@type': 'HowToStep', position: 1, name: 'Enter Your Website URL', text: 'Type or paste your website URL into the grader input at vibe2a.com or trifused.com/vibe2a.' },
      { '@type': 'HowToStep', position: 2, name: 'Click Analyze Site', text: 'Click "Analyze Site" to start the scan. Vibe2A checks SEO, security, performance, accessibility, email security, mobile readiness, and AI discoverability.' },
      { '@type': 'HowToStep', position: 3, name: 'Review Your Report Card', text: 'Get your A–F grade with category scores and a prioritized list of fixes. Share your report or download it as a PDF.' },
    ],
  },
]);

// ─── Grader static prerender ──────────────────────────────────────────────────

function buildGraderStaticHtml(): string {
  const metrics = [
    { title: 'Core Web Vitals', desc: 'LCP, FID, and CLS measured with Lighthouse for real-world performance scores.' },
    { title: 'Security Audit',  desc: 'HTTPS enforcement, security response headers, and mixed-content exposure.' },
    { title: 'SEO Analysis',    desc: 'Title tags, meta descriptions, heading structure, and crawlability signals.' },
    { title: 'Accessibility',   desc: 'WCAG compliance checks — alt text, ARIA, color contrast, and keyboard navigation.' },
    { title: 'Email Security',  desc: 'DMARC, DKIM, and SPF record validation to prevent domain spoofing.' },
    { title: 'Mobile-First',    desc: 'Viewport config, touch target sizes, and responsive layout verification.' },
    { title: 'AI Readiness',    desc: 'LLMs.txt, structured data, and signals that help AI crawlers understand your site.' },
    { title: 'Keyword Signals', desc: 'Keyword density, semantic content quality, and on-page relevance indicators.' },
  ];

  const metricsHtml = metrics.map((m) =>
    `<article style="padding:20px 24px;background:rgba(255,255,255,0.05);border-radius:12px;border:1px solid rgba(255,255,255,0.1);">
      <h3 style="font-size:1rem;font-weight:600;color:#ffffff;margin:0 0 6px;">${m.title}</h3>
      <p style="font-size:0.875rem;color:#94a3b8;margin:0;line-height:1.5;">${m.desc}</p>
    </article>`
  ).join('\n');

  return `<noscript><div style="font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:20px;color:#0f172a;background:#f8fafc;">
  <h1>Free Website Grader — TriFused</h1>
  <p>Analyze your website across 17+ metrics including Core Web Vitals, security, SEO, and accessibility. Get actionable recommendations in under 30 seconds.</p>
  <h2>What Gets Graded</h2>
  <ul>
    <li>Core Web Vitals — LCP, FID, CLS via Lighthouse</li>
    <li>Security — HTTPS, security headers, exposure risks</li>
    <li>SEO — meta tags, headings, structured data, crawlability</li>
    <li>Accessibility — WCAG compliance, ARIA, color contrast</li>
    <li>Email Security — DMARC, DKIM, SPF records</li>
    <li>Mobile-First — viewport, touch targets, responsive layout</li>
    <li>AI Readiness — LLM discoverability, structured data signals</li>
    <li>Keywords — keyword density and content quality</li>
  </ul>
  <p><a href="/grader">Grade My Website Free</a> | <a href="/vibe2a">Vibe2A Grader</a> | <a href="/sitemap.xml">Sitemap</a></p>
  <p>Please enable JavaScript for the full interactive experience.</p>
</div></noscript>
<div id="seo-prerender" style="position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:linear-gradient(to bottom right,#030712,#0f172a);overflow-y:auto;font-family:system-ui,-apple-system,BlinkMacSystemFont,sans-serif;color:#ffffff;">
  <nav style="background:rgba(3,7,18,0.85);border-bottom:1px solid rgba(255,255,255,0.06);padding:0 1.5rem;height:64px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:50;backdrop-filter:blur(12px);">
    <span style="font-size:1.25rem;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">TriFused</span>
    <a href="/api/login?source=grader&amp;returnTo=/portal/dashboard" style="background:linear-gradient(90deg,#6366f1,#8b5cf6);color:#ffffff;font-weight:600;padding:10px 18px;border-radius:8px;text-decoration:none;font-size:0.875rem;display:inline-block;">Free Account</a>
  </nav>

  <main id="main-content" style="max-width:896px;margin:0 auto;padding:80px 1.5rem 80px;">

    <section style="text-align:center;margin-bottom:64px;">
      <div style="display:inline-flex;align-items:center;gap:8px;padding:8px 18px;border-radius:9999px;background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.25);color:#818cf8;font-size:0.875rem;font-weight:500;margin-bottom:24px;">
        Free SEO Analyzer
      </div>

      <h1 style="font-size:clamp(2rem,6vw,3.75rem);font-weight:800;color:#ffffff;margin:0 0 20px;line-height:1.1;letter-spacing:-0.03em;">
        Website
        <span style="background:linear-gradient(90deg,#6366f1,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;"> Grader</span>
      </h1>

      <p style="font-size:1.125rem;color:#94a3b8;max-width:640px;margin:0 auto 36px;line-height:1.7;">
        Analyze your site&#39;s performance across <strong style="color:#ffffff;">17+ key metrics</strong> in under 30 seconds. Get actionable recommendations for site speed, mobile optimization, security, and SEO — delivered instantly.
      </p>

      <form action="/grader" method="GET" style="max-width:640px;margin:0 auto 40px;">
        <div style="display:flex;gap:10px;">
          <input type="url" name="url" placeholder="Enter your website URL — e.g. example.com"
            style="flex:1;padding:0 20px;height:56px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:12px;color:#ffffff;font-size:1rem;outline:none;min-width:0;"
            aria-label="Website URL to grade" />
          <button type="submit" style="height:56px;padding:0 28px;background:linear-gradient(90deg,#6366f1,#8b5cf6);color:#ffffff;font-weight:700;font-size:1rem;border:none;border-radius:12px;cursor:pointer;white-space:nowrap;flex-shrink:0;">
            Grade Site
          </button>
        </div>
      </form>

      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;">
        <span style="display:flex;align-items:center;gap:6px;color:#94a3b8;font-size:0.875rem;"><span style="color:#6366f1;">&#9889;</span> Core Web Vitals</span>
        <span style="display:flex;align-items:center;gap:6px;color:#94a3b8;font-size:0.875rem;"><span style="color:#6366f1;">&#128737;</span> Security Audit</span>
        <span style="display:flex;align-items:center;gap:6px;color:#94a3b8;font-size:0.875rem;"><span style="color:#6366f1;">&#128241;</span> Mobile-First</span>
        <span style="display:flex;align-items:center;gap:6px;color:#94a3b8;font-size:0.875rem;"><span style="color:#6366f1;">&#128269;</span> SEO Analysis</span>
      </div>
    </section>

    <section style="margin-bottom:64px;" aria-label="What gets graded">
      <h2 style="text-align:center;font-size:1.875rem;font-weight:700;color:#ffffff;margin:0 0 12px;">17+ Metrics, One Report</h2>
      <p style="text-align:center;color:#94a3b8;margin:0 0 40px;line-height:1.6;">Everything that affects your site&#39;s ranking, security, and user experience — analyzed instantly.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;">
        ${metricsHtml}
      </div>
    </section>

    <section style="margin-bottom:64px;" aria-label="Why use TriFused Grader">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;">
        <div style="text-align:center;padding:28px 20px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <div style="font-size:2.5rem;margin-bottom:16px;">&#9889;</div>
          <h3 style="font-size:1.125rem;font-weight:700;color:#ffffff;margin:0 0 8px;">30-Second Analysis</h3>
          <p style="color:#94a3b8;font-size:0.875rem;margin:0;line-height:1.6;">17+ metrics checked in under 30 seconds. No waiting, no signup required.</p>
        </div>
        <div style="text-align:center;padding:28px 20px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <div style="font-size:2.5rem;margin-bottom:16px;">&#127919;</div>
          <h3 style="font-size:1.125rem;font-weight:700;color:#ffffff;margin:0 0 8px;">Actionable Fixes</h3>
          <p style="color:#94a3b8;font-size:0.875rem;margin:0;line-height:1.6;">Every issue comes with a clear explanation and step-by-step improvement instructions.</p>
        </div>
        <div style="text-align:center;padding:28px 20px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <div style="font-size:2.5rem;margin-bottom:16px;">&#128202;</div>
          <h3 style="font-size:1.125rem;font-weight:700;color:#ffffff;margin:0 0 8px;">Track Progress</h3>
          <p style="color:#94a3b8;font-size:0.875rem;margin:0;line-height:1.6;">Create a free account to save reports, track improvements over time, and monitor multiple sites.</p>
        </div>
      </div>
    </section>

    <section style="text-align:center;padding:48px 0;" aria-label="Get started">
      <h2 style="font-size:clamp(1.5rem,4vw,2.25rem);font-weight:700;color:#ffffff;margin:0 0 16px;">Find Out How Your Website Scores</h2>
      <p style="font-size:1.125rem;color:#94a3b8;margin:0 0 32px;line-height:1.6;">Free. No signup required. Results in seconds.</p>
      <a href="/grader" style="display:inline-flex;align-items:center;gap:8px;background:linear-gradient(90deg,#6366f1,#8b5cf6);color:#ffffff;font-weight:700;font-size:1.125rem;padding:16px 36px;border-radius:12px;text-decoration:none;">
        Grade My Website Free &#8594;
      </a>
    </section>

  </main>
</div>`;
}

const GRADER_JSON_LD = JSON.stringify([
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'TriFused Website Grader',
    url: 'https://trifused.com/grader',
    description: 'Free website grader analyzing 17+ metrics including Core Web Vitals, security headers, SEO, accessibility, email security, mobile readiness, and AI discoverability. Get actionable improvement tips in under 30 seconds.',
    applicationCategory: 'SEO Tool',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', description: 'Free website grade — no signup required' },
    featureList: [
      'Core Web Vitals (LCP, FID, CLS) via Lighthouse',
      'Security audit — HTTPS, headers, mixed content',
      'SEO analysis — meta tags, headings, structured data',
      'WCAG accessibility compliance check',
      'DMARC, DKIM, SPF email security scan',
      'Mobile responsiveness and viewport check',
      'AI readiness and LLM discoverability score',
      'Keyword density and content quality analysis',
    ],
    provider: { '@type': 'Organization', name: 'TriFused', url: 'https://trifused.com' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Grade Your Website for Free',
    description: 'Get a complete website performance report in three steps using the TriFused Website Grader.',
    totalTime: 'PT1M',
    step: [
      { '@type': 'HowToStep', position: 1, name: 'Enter Your Website URL', text: 'Type or paste your website URL into the grader input at trifused.com/grader.' },
      { '@type': 'HowToStep', position: 2, name: 'Click Grade Site', text: 'Click "Grade Site" to start the analysis across 17+ metrics including Core Web Vitals, security, SEO, and accessibility.' },
      { '@type': 'HowToStep', position: 3, name: 'Review Your Report', text: 'Get a detailed grade report with scores per category and a prioritized list of actionable improvements.' },
    ],
  },
]);

// ─── applyRouteMeta ───────────────────────────────────────────────────────────

export function applyRouteMeta(html: string, url: string, baseUrl?: string, vibe2aStats?: Vibe2AStats): string {
  const route = url.split('?')[0];

  const matchedRoute = Object.keys(routeMetaTags).find((r) => route.startsWith(r));
  if (!matchedRoute) return html;

  const meta = routeMetaTags[matchedRoute];

  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>/i);
  const doctype = doctypeMatch ? doctypeMatch[0] : '<!DOCTYPE html>';

  const $ = cheerio.load(html);

  $('title').text(meta.title);
  $('meta[name="description"]').attr('content', meta.description);
  $('meta[property="og:title"]').attr('content', meta.title);
  $('meta[property="og:description"]').attr('content', meta.description);
  $('meta[name="twitter:title"]').attr('content', meta.title);
  $('meta[name="twitter:description"]').attr('content', meta.description);

  if (meta.image) {
    const imageUrl = baseUrl ? `${baseUrl}${meta.image}` : meta.image;
    $('meta[property="og:image"]').attr('content', imageUrl);
    $('meta[name="twitter:image"]').attr('content', imageUrl);
  }

  if (baseUrl) {
    $('meta[property="og:url"]').attr('content', `${baseUrl}${route}`);
  }

  if (matchedRoute === '/vibe2a') {
    // Canonical: vibe2a.com domain gets its own canonical, otherwise trifused.com
    const host = baseUrl ? baseUrl.replace(/^https?:\/\//, '').split(':')[0] : '';
    const isVibe2aDomain = host === 'vibe2a.com' || host === 'www.vibe2a.com';
    const canonicalHref = isVibe2aDomain ? 'https://vibe2a.com/' : 'https://trifused.com/vibe2a';

    if ($('link[rel="canonical"]').length) {
      $('link[rel="canonical"]').attr('href', canonicalHref);
    } else {
      $('head').append(`<link rel="canonical" href="${canonicalHref}">`);
    }

    $('script[type="application/ld+json"]').remove();
    $('head').append(`<script type="application/ld+json">${VIBE2A_JSON_LD}</script>`);

    const stats: Vibe2AStats = vibe2aStats ?? { scanCount: 100, avgLift: 12, avgFixes: 8 };
    $('#root').before(buildVibe2AStaticHtml(stats));
  }

  if (matchedRoute === '/1year') {
    const canonicalHref = `${baseUrl || ''}/1year`;

    if ($('link[rel="canonical"]').length) {
      $('link[rel="canonical"]').attr('href', canonicalHref);
    } else {
      $('head').append(`<link rel="canonical" href="${canonicalHref}">`);
    }

    $('script[type="application/ld+json"]').remove();
    $('head').append(`<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Vibe2A — 1-Year Site Scan & Scheduled Reporting',
      url: canonicalHref,
      description: routeMetaTags['/1year'].description,
      isPartOf: { '@type': 'WebSite', name: 'Vibe2A', url: 'https://vibe2a.com' },
      about: { '@type': 'WebApplication', name: 'Vibe2A', url: 'https://vibe2a.com', applicationCategory: 'SEO Tool' },
    })}</script>`);
    $('#root').before(buildVibe2ACampaignStaticHtml());
  }

  if (matchedRoute === '/grader') {
    const canonicalHref = 'https://trifused.com/grader';

    if ($('link[rel="canonical"]').length) {
      $('link[rel="canonical"]').attr('href', canonicalHref);
    } else {
      $('head').append(`<link rel="canonical" href="${canonicalHref}">`);
    }

    $('script[type="application/ld+json"]').remove();
    $('head').append(`<script type="application/ld+json">${GRADER_JSON_LD}</script>`);

    $('#root').before(buildGraderStaticHtml());
  }

  return doctype + '\n' + $.html();
}

export function applyProductMeta(
  html: string,
  product: ProductPageMeta,
  baseUrl: string,
): string {
  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>/i);
  const doctype = doctypeMatch ? doctypeMatch[0] : '<!DOCTYPE html>';
  const $ = cheerio.load(html);
  const hostname = (() => {
    try {
      return new URL(baseUrl).hostname.toLowerCase();
    } catch {
      return '';
    }
  })();
  const isVibe2A = hostname === 'vibe2a.com' || hostname === 'www.vibe2a.com';
  const brandName = isVibe2A ? 'Vibe2A' : 'TriFused';
  const canonicalUrl = `${baseUrl}/products/${encodeURIComponent(product.id)}`;
  const imageUrl = product.image || `${baseUrl}/${isVibe2A ? 'vibe2a-og-image.jpg' : 'opengraph.png'}`;
  const title = `${product.name} | ${brandName}`;

  const priceText = product.price
    ? new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: product.price.currency.toUpperCase(),
      }).format(product.price.unitAmount / 100)
    : null;
  const billingText = priceText
    ? `${priceText}${product.price?.interval ? `/${product.price.interval}` : ''}`
    : null;
  const description = [
    product.description?.trim() || `Premium service from ${brandName}`,
    billingText,
  ].filter(Boolean).join(' · ');

  $('title').text(title);
  $('meta[name="description"]').attr('content', description);
  $('meta[property="og:title"]').attr('content', product.name);
  $('meta[property="og:description"]').attr('content', description);
  $('meta[property="og:type"]').attr('content', 'product');
  $('meta[property="og:url"]').attr('content', canonicalUrl);
  $('meta[property="og:image"]').attr('content', imageUrl);
  if ($('meta[property="og:site_name"]').length) {
    $('meta[property="og:site_name"]').attr('content', brandName);
  } else {
    $('head').append(`<meta property="og:site_name" content="${brandName}">`);
  }
  $('meta[name="twitter:card"]').attr('content', 'summary_large_image');
  $('meta[name="twitter:title"]').attr('content', product.name);
  $('meta[name="twitter:description"]').attr('content', description);
  $('meta[name="twitter:image"]').attr('content', imageUrl);

  if ($('link[rel="canonical"]').length) {
    $('link[rel="canonical"]').attr('href', canonicalUrl);
  } else {
    $('head').append(`<link rel="canonical" href="${canonicalUrl}">`);
  }

  if (isVibe2A) {
    $('link[rel="icon"]').attr({ href: '/vibe2a-icon.png', type: 'image/png' });
    $('link[rel="apple-touch-icon"]').attr('href', '/vibe2a-icon.png');
  }

  if (product.price) {
    $('head').append(
      `<meta property="product:price:amount" content="${(product.price.unitAmount / 100).toFixed(2)}">`,
      `<meta property="product:price:currency" content="${product.price.currency.toUpperCase()}">`,
    );
  }

  $('#product-page-json-ld').remove();
  $('head').append(
    `<script id="product-page-json-ld" type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || undefined,
      image: [imageUrl],
      sku: product.id,
      url: canonicalUrl,
      brand: { '@type': 'Brand', name: brandName },
      offers: product.price
        ? {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: product.price.currency.toUpperCase(),
            price: (product.price.unitAmount / 100).toFixed(2),
            availability: 'https://schema.org/InStock',
          }
        : undefined,
    }).replace(/</g, '\\u003c')}</script>`,
  );

  return doctype + '\n' + $.html();
}
