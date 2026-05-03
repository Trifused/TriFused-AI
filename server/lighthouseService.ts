import puppeteer, { Browser } from 'puppeteer';
import { execSync } from 'child_process';
import { validateUrlForSSRF } from './utils/ssrfProtection';

interface LighthouseResult {
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
  pwa: number;
  metrics: {
    firstContentfulPaint: number;
    largestContentfulPaint: number;
    totalBlockingTime: number;
    cumulativeLayoutShift: number;
    speedIndex: number;
    timeToInteractive: number;
  };
  audits: {
    id: string;
    title: string;
    score: number | null;
    displayValue?: string;
  }[];
}

class LighthouseService {
  async runAudit(url: string): Promise<LighthouseResult> {
    // Full DNS-resolving SSRF validation before launching browser.
    // The resolved IP is pinned via --host-resolver-rules so Chromium does not
    // perform a second DNS lookup that could be poisoned (DNS-rebinding).
    const ssrfCheck = await validateUrlForSSRF(url);
    if (!ssrfCheck.valid) {
      throw new Error(ssrfCheck.error ?? 'URL not allowed');
    }
    const hostname = new URL(url).hostname;
    const resolvedIp = ssrfCheck.resolvedIp!;
    const hostResolverRule = `MAP ${hostname} ${resolvedIp}`;

    let browser: Browser | null = null;
    
    try {
      // Use system-installed Chromium instead of Puppeteer's bundled Chrome
      let chromiumPath = process.env.PUPPETEER_EXECUTABLE_PATH;
      if (!chromiumPath) {
        try {
          chromiumPath = execSync('which chromium', { encoding: 'utf8' }).trim();
        } catch {
          chromiumPath = '/usr/bin/chromium';
        }
      }
      
      browser = await puppeteer.launch({
        headless: true,
        executablePath: chromiumPath,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          `--host-resolver-rules=${hostResolverRule}`,
        ],
      });

      // Intercept document navigations on every target Lighthouse creates so
      // that HTTP redirects and JS navigations are re-validated against SSRF
      // policy — closing the DNS-rebinding window that --host-resolver-rules
      // alone cannot fully cover (it only pins the initial hostname).
      browser.on('targetcreated', async (target) => {
        try {
          const newPage = await target.page();
          if (!newPage) return;
          await newPage.setRequestInterception(true);
          newPage.on('request', (req) => {
            if (req.resourceType() === 'document') {
              validateUrlForSSRF(req.url())
                .then((check) => {
                  if (!check.valid) {
                    req.abort('addressunreachable').catch(() => {});
                  } else {
                    req.continue().catch(() => {});
                  }
                })
                .catch(() => req.abort('failed').catch(() => {}));
            } else {
              req.continue().catch(() => {});
            }
          });
        } catch {
          // Ignore races where Lighthouse has already closed the target
        }
      });

      const { default: lighthouse } = await import('lighthouse');
      
      const wsUrl = new URL(browser.wsEndpoint());
      const port = parseInt(wsUrl.port, 10);
      
      const result = await lighthouse(url, {
        port,
        output: 'json',
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo', 'pwa'],
        formFactor: 'desktop',
        screenEmulation: {
          mobile: false,
          width: 1350,
          height: 940,
          deviceScaleFactor: 1,
          disabled: false,
        },
        throttling: {
          rttMs: 40,
          throughputKbps: 10240,
          cpuSlowdownMultiplier: 1,
          requestLatencyMs: 0,
          downloadThroughputKbps: 0,
          uploadThroughputKbps: 0,
        },
      });

      if (!result || !result.lhr) {
        throw new Error('Lighthouse audit failed - no result returned');
      }

      const lhr = result.lhr;
      const categories = lhr.categories;
      const audits = lhr.audits;

      const extractedAudits = [
        'first-contentful-paint',
        'largest-contentful-paint',
        'total-blocking-time',
        'cumulative-layout-shift',
        'speed-index',
        'interactive',
        'server-response-time',
        'render-blocking-resources',
        'uses-responsive-images',
        'uses-optimized-images',
        'uses-text-compression',
        'uses-rel-preconnect',
        'font-display',
      ].map(id => {
        const audit = audits[id];
        return audit ? {
          id,
          title: audit.title,
          score: audit.score,
          displayValue: audit.displayValue,
        } : null;
      }).filter(Boolean) as LighthouseResult['audits'];

      return {
        performance: Math.round((categories.performance?.score || 0) * 100),
        accessibility: Math.round((categories.accessibility?.score || 0) * 100),
        bestPractices: Math.round((categories['best-practices']?.score || 0) * 100),
        seo: Math.round((categories.seo?.score || 0) * 100),
        pwa: Math.round((categories.pwa?.score || 0) * 100),
        metrics: {
          firstContentfulPaint: audits['first-contentful-paint']?.numericValue || 0,
          largestContentfulPaint: audits['largest-contentful-paint']?.numericValue || 0,
          totalBlockingTime: audits['total-blocking-time']?.numericValue || 0,
          cumulativeLayoutShift: audits['cumulative-layout-shift']?.numericValue || 0,
          speedIndex: audits['speed-index']?.numericValue || 0,
          timeToInteractive: audits['interactive']?.numericValue || 0,
        },
        audits: extractedAudits,
      };
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  formatMetricValue(metric: string, value: number): string {
    switch (metric) {
      case 'firstContentfulPaint':
      case 'largestContentfulPaint':
      case 'speedIndex':
      case 'timeToInteractive':
      case 'totalBlockingTime':
        return `${(value / 1000).toFixed(1)}s`;
      case 'cumulativeLayoutShift':
        return value.toFixed(3);
      default:
        return String(value);
    }
  }

  getScoreColor(score: number): 'green' | 'orange' | 'red' {
    if (score >= 90) return 'green';
    if (score >= 50) return 'orange';
    return 'red';
  }
}

export const lighthouseService = new LighthouseService();
