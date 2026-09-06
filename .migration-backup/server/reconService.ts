import * as dns from "dns/promises";

export interface SubdomainResult {
  subdomain: string;
  ipAddress?: string;
  isActive: boolean;
}

export interface TechStackResult {
  name: string;
  category: string;
  version?: string;
  confidence: number;
}

export interface BreachResult {
  domain: string;
  breachCount: number;
  breaches: Array<{
    name: string;
    breachDate: string;
    dataClasses: string[];
  }>;
}

export interface WhoisResult {
  registrar?: string;
  createdDate?: string;
  expiresDate?: string;
  updatedDate?: string;
  nameServers?: string[];
  registrantOrg?: string;
  registrantCountry?: string;
}

export interface ReconResult {
  reconScore: number;
  subdomains: SubdomainResult[];
  techStack: TechStackResult[];
  breachData: BreachResult | null;
  whoisData: WhoisResult | null;
  findings: Array<{
    category: string;
    issue: string;
    impact: string;
    priority: string;
    passed: boolean;
  }>;
}

async function discoverSubdomains(domain: string): Promise<SubdomainResult[]> {
  const subdomains: SubdomainResult[] = [];
  
  try {
    const response = await fetch(`https://crt.sh/?q=%.${encodeURIComponent(domain)}&output=json`, {
      signal: AbortSignal.timeout(15000),
    });
    
    if (!response.ok) {
      console.error("crt.sh API error:", response.status);
      return subdomains;
    }
    
    const data = await response.json() as Array<{ name_value: string; common_name: string }>;
    const uniqueSubdomains = new Set<string>();
    
    for (const entry of data) {
      const names = entry.name_value.split("\n");
      for (const name of names) {
        const cleanName = name.trim().toLowerCase();
        if (cleanName.endsWith(domain) && !cleanName.startsWith("*")) {
          uniqueSubdomains.add(cleanName);
        }
      }
    }
    
    const subdomainArray = Array.from(uniqueSubdomains).slice(0, 50);
    
    for (const subdomain of subdomainArray) {
      try {
        const addresses = await dns.resolve4(subdomain);
        subdomains.push({
          subdomain,
          ipAddress: addresses[0],
          isActive: true,
        });
      } catch {
        subdomains.push({
          subdomain,
          isActive: false,
        });
      }
    }
    
    return subdomains;
  } catch (error) {
    console.error("Subdomain discovery error:", error);
    return subdomains;
  }
}

async function detectTechStack(url: string, html: string): Promise<TechStackResult[]> {
  const techStack: TechStackResult[] = [];
  
  const patterns: Array<{ name: string; category: string; pattern: RegExp; confidence: number }> = [
    { name: "React", category: "JavaScript Framework", pattern: /react|__REACT|_reactRootContainer/i, confidence: 90 },
    { name: "Vue.js", category: "JavaScript Framework", pattern: /vue\.js|__vue__|v-bind|v-if|v-for/i, confidence: 90 },
    { name: "Angular", category: "JavaScript Framework", pattern: /ng-app|ng-controller|angular\.js|@angular/i, confidence: 90 },
    { name: "Next.js", category: "JavaScript Framework", pattern: /__NEXT_DATA__|_next\/static/i, confidence: 95 },
    { name: "Nuxt.js", category: "JavaScript Framework", pattern: /__NUXT__|_nuxt/i, confidence: 95 },
    { name: "jQuery", category: "JavaScript Library", pattern: /jquery[\.\-]?\d|jquery\.min\.js/i, confidence: 95 },
    { name: "Bootstrap", category: "CSS Framework", pattern: /bootstrap[\.\-]?\d|bootstrap\.min\.css/i, confidence: 95 },
    { name: "Tailwind CSS", category: "CSS Framework", pattern: /tailwindcss|tailwind\.min\.css/i, confidence: 90 },
    { name: "WordPress", category: "CMS", pattern: /wp-content|wp-includes|wordpress/i, confidence: 95 },
    { name: "Shopify", category: "E-commerce", pattern: /cdn\.shopify\.com|shopify\.com/i, confidence: 95 },
    { name: "Wix", category: "Website Builder", pattern: /wix\.com|wixstatic\.com/i, confidence: 95 },
    { name: "Squarespace", category: "Website Builder", pattern: /squarespace\.com|sqsp\.net/i, confidence: 95 },
    { name: "Webflow", category: "Website Builder", pattern: /webflow\.com|assets\.website-files\.com/i, confidence: 95 },
    { name: "Google Analytics", category: "Analytics", pattern: /google-analytics\.com|gtag|ga\.js|analytics\.js/i, confidence: 95 },
    { name: "Google Tag Manager", category: "Tag Manager", pattern: /googletagmanager\.com|gtm\.js/i, confidence: 95 },
    { name: "Facebook Pixel", category: "Analytics", pattern: /connect\.facebook\.net|fbevents\.js/i, confidence: 95 },
    { name: "Cloudflare", category: "CDN/Security", pattern: /cloudflare\.com|cf-ray|__cf_bm/i, confidence: 90 },
    { name: "AWS", category: "Cloud Provider", pattern: /amazonaws\.com|aws\.amazon\.com/i, confidence: 85 },
    { name: "Stripe", category: "Payment", pattern: /js\.stripe\.com|stripe\.js/i, confidence: 95 },
    { name: "PayPal", category: "Payment", pattern: /paypal\.com|paypalobjects\.com/i, confidence: 95 },
    { name: "HubSpot", category: "Marketing", pattern: /hubspot\.com|hs-scripts\.com|hbspt/i, confidence: 95 },
    { name: "Intercom", category: "Customer Support", pattern: /intercom\.io|intercomcdn\.com/i, confidence: 95 },
    { name: "Zendesk", category: "Customer Support", pattern: /zendesk\.com|zdassets\.com/i, confidence: 95 },
    { name: "Hotjar", category: "Analytics", pattern: /hotjar\.com|static\.hotjar\.com/i, confidence: 95 },
    { name: "Segment", category: "Analytics", pattern: /cdn\.segment\.com|segment\.io/i, confidence: 95 },
    { name: "Mailchimp", category: "Email Marketing", pattern: /mailchimp\.com|list-manage\.com/i, confidence: 95 },
    { name: "reCAPTCHA", category: "Security", pattern: /recaptcha|google\.com\/recaptcha/i, confidence: 95 },
    { name: "Sentry", category: "Error Tracking", pattern: /sentry\.io|browser\.sentry-cdn\.com/i, confidence: 95 },
    { name: "Vercel", category: "Hosting", pattern: /vercel\.app|\.vercel\.com/i, confidence: 90 },
    { name: "Netlify", category: "Hosting", pattern: /netlify\.app|netlify\.com/i, confidence: 90 },
    { name: "Heroku", category: "Hosting", pattern: /herokuapp\.com/i, confidence: 90 },
  ];
  
  for (const { name, category, pattern, confidence } of patterns) {
    if (pattern.test(html)) {
      techStack.push({ name, category, confidence });
    }
  }
  
  return techStack;
}

async function lookupWhois(domain: string): Promise<WhoisResult | null> {
  try {
    const response = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      signal: AbortSignal.timeout(10000),
      headers: {
        'Accept': 'application/rdap+json',
      },
    });
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json() as any;
    
    const result: WhoisResult = {};
    
    for (const event of data.events || []) {
      if (event.eventAction === "registration") {
        result.createdDate = event.eventDate;
      } else if (event.eventAction === "expiration") {
        result.expiresDate = event.eventDate;
      } else if (event.eventAction === "last changed") {
        result.updatedDate = event.eventDate;
      }
    }
    
    if (data.nameservers) {
      result.nameServers = data.nameservers.map((ns: any) => ns.ldhName).filter(Boolean);
    }
    
    for (const entity of data.entities || []) {
      if (entity.roles?.includes("registrar")) {
        result.registrar = entity.vcardArray?.[1]?.find((v: any) => v[0] === "fn")?.[3];
      }
      if (entity.roles?.includes("registrant")) {
        result.registrantOrg = entity.vcardArray?.[1]?.find((v: any) => v[0] === "org")?.[3];
      }
    }
    
    return result;
  } catch (error) {
    console.error("WHOIS lookup error:", error);
    return null;
  }
}

async function checkBreaches(domain: string): Promise<BreachResult | null> {
  const apiKey = process.env.HIBP_API_KEY;
  
  if (!apiKey) {
    return null;
  }
  
  try {
    const response = await fetch(`https://haveibeenpwned.com/api/v3/breaches?domain=${encodeURIComponent(domain)}`, {
      signal: AbortSignal.timeout(10000),
      headers: {
        'hibp-api-key': apiKey,
        'User-Agent': 'Vibe2A-Grader',
      },
    });
    
    if (response.status === 404) {
      return { domain, breachCount: 0, breaches: [] };
    }
    
    if (!response.ok) {
      console.error("HIBP API error:", response.status);
      return null;
    }
    
    const data = await response.json() as Array<{
      Name: string;
      BreachDate: string;
      DataClasses: string[];
    }>;
    
    return {
      domain,
      breachCount: data.length,
      breaches: data.slice(0, 10).map(b => ({
        name: b.Name,
        breachDate: b.BreachDate,
        dataClasses: b.DataClasses,
      })),
    };
  } catch (error) {
    console.error("Breach check error:", error);
    return null;
  }
}

function calculateReconScore(
  subdomains: SubdomainResult[],
  techStack: TechStackResult[],
  breachData: BreachResult | null,
  whoisData: WhoisResult | null
): { score: number; findings: ReconResult["findings"] } {
  let score = 100;
  const findings: ReconResult["findings"] = [];
  
  const activeSubdomains = subdomains.filter(s => s.isActive).length;
  if (activeSubdomains > 20) {
    score -= 10;
    findings.push({
      category: "reconnaissance",
      issue: `Large attack surface: ${activeSubdomains} active subdomains discovered`,
      impact: "More subdomains increase potential entry points for attackers",
      priority: "important",
      passed: false,
    });
  } else if (activeSubdomains > 0) {
    findings.push({
      category: "reconnaissance",
      issue: `${activeSubdomains} active subdomains discovered`,
      impact: "Subdomain inventory is manageable",
      priority: "optional",
      passed: true,
    });
  }
  
  const securityTech = techStack.filter(t => 
    t.category === "Security" || t.name === "Cloudflare" || t.name === "reCAPTCHA"
  );
  if (securityTech.length > 0) {
    findings.push({
      category: "reconnaissance",
      issue: `Security technologies detected: ${securityTech.map(t => t.name).join(", ")}`,
      impact: "Active security measures in place",
      priority: "optional",
      passed: true,
    });
  } else {
    score -= 5;
    findings.push({
      category: "reconnaissance",
      issue: "No security technologies detected",
      impact: "Consider adding WAF, bot protection, or CAPTCHA",
      priority: "important",
      passed: false,
    });
  }
  
  if (breachData && breachData.breachCount > 0) {
    score -= Math.min(20, breachData.breachCount * 5);
    findings.push({
      category: "reconnaissance",
      issue: `Domain associated with ${breachData.breachCount} known data breach(es)`,
      impact: "Credentials or data from this domain may be exposed",
      priority: "critical",
      passed: false,
    });
  } else if (breachData) {
    findings.push({
      category: "reconnaissance",
      issue: "No known data breaches for this domain",
      impact: "Domain not found in public breach databases",
      priority: "optional",
      passed: true,
    });
  }
  
  if (whoisData?.expiresDate) {
    const expiresAt = new Date(whoisData.expiresDate);
    const daysUntilExpiry = Math.floor((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 30) {
      score -= 15;
      findings.push({
        category: "reconnaissance",
        issue: `Domain expires in ${daysUntilExpiry} days`,
        impact: "Domain at risk of expiration - renew immediately",
        priority: "critical",
        passed: false,
      });
    } else if (daysUntilExpiry < 90) {
      score -= 5;
      findings.push({
        category: "reconnaissance",
        issue: `Domain expires in ${daysUntilExpiry} days`,
        impact: "Consider renewing domain soon",
        priority: "important",
        passed: false,
      });
    } else {
      findings.push({
        category: "reconnaissance",
        issue: `Domain valid for ${daysUntilExpiry} days`,
        impact: "Domain registration is current",
        priority: "optional",
        passed: true,
      });
    }
  }
  
  return { score: Math.max(0, score), findings };
}

export async function runReconnaissance(url: string, html: string): Promise<ReconResult> {
  const parsedUrl = new URL(url);
  const domain = parsedUrl.hostname.replace(/^www\./, "");
  
  const [subdomains, techStack, breachData, whoisData] = await Promise.all([
    discoverSubdomains(domain),
    detectTechStack(url, html),
    checkBreaches(domain),
    lookupWhois(domain),
  ]);
  
  const { score, findings } = calculateReconScore(subdomains, techStack, breachData, whoisData);
  
  return {
    reconScore: score,
    subdomains,
    techStack,
    breachData,
    whoisData,
    findings,
  };
}
