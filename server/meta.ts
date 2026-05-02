import * as cheerio from 'cheerio';

export const routeMetaTags: Record<string, { title: string; description: string; image?: string }> = {
  '/grader': {
    title: 'Free Website Grader | TriFused',
    description: 'Free website grader tool. Analyze your site for SEO, security, performance, accessibility, and email security. Get actionable improvement tips.',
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
};

function buildVibe2AStaticHtml(): string {
  const features = [
    {
      title: 'SEO Analysis',
      headline: 'On-page optimization score',
      desc: 'Meta tags, headings, structured data, sitemap, and indexability checks.',
    },
    {
      title: 'Security Check',
      headline: 'HTTPS, headers & vulnerabilities',
      desc: 'SSL/TLS grade, security headers, mixed content, and exposure risks.',
    },
    {
      title: 'Performance',
      headline: 'Core Web Vitals grade',
      desc: 'Lighthouse scores, load time, LCP, FID, CLS, and resource efficiency.',
    },
    {
      title: 'Keywords',
      headline: 'Content & keyword signals',
      desc: 'Keyword density, semantic relevance, and content quality indicators.',
    },
    {
      title: 'Accessibility',
      headline: 'WCAG compliance score',
      desc: 'Alt text, ARIA labels, color contrast, keyboard navigation, and ADA readiness.',
    },
    {
      title: 'Email Security',
      headline: 'DMARC, DKIM & SPF',
      desc: 'Email authentication records that protect your domain from spoofing.',
    },
    {
      title: 'Mobile Ready',
      headline: 'Responsive design check',
      desc: 'Viewport, touch targets, font sizes, and mobile-first rendering.',
    },
    {
      title: 'AI Readiness',
      headline: 'LLM discoverability score',
      desc: 'How visible your site is to AI crawlers like GPT, Claude, and Perplexity.',
    },
  ];

  const featuresHtml = features
    .map(
      (f) => `<article style="padding:24px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
      <h3 style="font-size:1.125rem;font-weight:600;color:#ffffff;margin:0 0 4px;">${f.title}</h3>
      <p style="font-size:0.875rem;color:#22d3ee;margin:0 0 8px;">${f.headline}</p>
      <p style="font-size:0.875rem;color:#94a3b8;margin:0;line-height:1.5;">${f.desc}</p>
    </article>`
    )
    .join('\n');

  return `<noscript><div style="font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:20px;color:#0f172a;background:#f8fafc;">
  <h1>Vibe2A — Free Website SEO Grader &amp; AI Readiness Report Card</h1>
  <p>Grade your website for SEO, security, performance, accessibility, email security, mobile readiness, and AI discoverability — free, in under 30 seconds.</p>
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
        Free AI Website Grader &amp; Report Card
      </div>

      <h1 style="font-size:clamp(2rem,6vw,3.75rem);font-weight:800;color:#ffffff;margin:0 0 20px;line-height:1.1;letter-spacing:-0.03em;">
        Grade Your Website from F to A
        <span style="display:block;background:linear-gradient(90deg,#4ade80,#22d3ee,#60a5fa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">
          Free SEO &amp; AI Readiness Score
        </span>
      </h1>

      <p style="font-size:1.125rem;color:#94a3b8;max-width:640px;margin:0 auto 36px;line-height:1.7;">
        Get your website&#39;s SEO grade, security audit, Core Web Vitals score, and AI readiness report card in 30 seconds. Free. No signup required.
      </p>

      <form action="/vibe2a" method="GET" style="max-width:640px;margin:0 auto 40px;">
        <div style="display:flex;gap:10px;padding:8px;background:rgba(255,255,255,0.05);border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
          <input
            type="url"
            name="url"
            placeholder="Enter your website URL — e.g. yourdomain.com"
            style="flex:1;padding:0 16px;height:56px;background:transparent;border:none;color:#ffffff;font-size:1rem;outline:none;min-width:0;"
            aria-label="Website URL to grade"
          />
          <button type="submit" style="height:56px;padding:0 28px;background:linear-gradient(90deg,#22c55e,#06b6d4);color:#0f172a;font-weight:700;font-size:1rem;border:none;border-radius:12px;cursor:pointer;white-space:nowrap;flex-shrink:0;">
            Analyze Site
          </button>
        </div>
      </form>

      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;">
        <div style="display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);">
          <span style="color:#22d3ee;font-weight:700;">100+</span>
          <span style="color:#64748b;font-size:0.875rem;">Sites Graded</span>
        </div>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">Lighthouse</span>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">Core Web Vitals</span>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">DMARC</span>
        <span style="padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.05);color:#64748b;font-size:0.875rem;">AI Crawlers</span>
      </div>
    </section>

    <section style="margin-bottom:64px;" aria-label="What Vibe2A analyzes">
      <h2 style="text-align:center;font-size:1.875rem;font-weight:700;color:#ffffff;margin:0 0 12px;">8 Dimensions of Website Health</h2>
      <p style="text-align:center;color:#94a3b8;margin:0 0 40px;line-height:1.6;">Every grade checks these critical factors that affect your ranking, security, and AI discoverability.</p>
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

  </main>
</div>`;
}

const VIBE2A_JSON_LD = JSON.stringify([
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Vibe2A',
    url: 'https://trifused.com/vibe2a',
    description:
      'Free website grader that scores SEO, security, performance, accessibility, email security, mobile readiness, and AI discoverability in under 30 seconds.',
    applicationCategory: 'SEO Tool',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      description: 'Free website grade — no signup required',
    },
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
    provider: {
      '@type': 'Organization',
      name: 'TriFused',
      url: 'https://trifused.com',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Grade Your Website with Vibe2A',
    description:
      'Get a complete website health report including SEO, security, performance, and AI readiness in three steps.',
    totalTime: 'PT1M',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Your Website URL',
        text: 'Type or paste your website URL into the grader input field at vibe2a.com or trifused.com/vibe2a.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Click Analyze Site',
        text: 'Click the "Analyze Site" button to start the scan. Vibe2A checks SEO, security, performance, accessibility, email security, mobile readiness, and AI discoverability.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Review Your Report Card',
        text: 'Get your A–F grade with category scores and a prioritized list of fixes. Share your report or download it as a PDF.',
      },
    ],
  },
]);

export function applyRouteMeta(html: string, url: string, baseUrl?: string): string {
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
    // Determine canonical based on host: vibe2a.com domain gets its own canonical
    const host = baseUrl ? baseUrl.replace(/^https?:\/\//, '').split(':')[0] : '';
    const isVibe2aDomain = host === 'vibe2a.com' || host === 'www.vibe2a.com';
    const canonicalHref = isVibe2aDomain
      ? 'https://vibe2a.com/'
      : 'https://trifused.com/vibe2a';

    if ($('link[rel="canonical"]').length) {
      $('link[rel="canonical"]').attr('href', canonicalHref);
    } else {
      $('head').append(`<link rel="canonical" href="${canonicalHref}">`);
    }

    $('script[type="application/ld+json"]').remove();
    $('head').append(
      `<script type="application/ld+json">${VIBE2A_JSON_LD}</script>`
    );

    const staticBlock = buildVibe2AStaticHtml();
    $('#root').before(staticBlock);
  }

  return doctype + '\n' + $.html();
}
