import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { savePendingScan } from "@/lib/pendingScan";
import { useLocation } from "wouter";
import { CookieConsent } from "@/components/ui/cookie-consent";
import { Fireworks } from "@/components/ui/fireworks";
import { SocialPreviewCard } from "@/components/ui/social-preview-card";
import { Vibe2AExplainer } from "@/components/features/vibe2a-explainer";
import { 
  Search, 
  Shield, 
  Zap, 
  FileText, 
  Key, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Loader2,
  Globe,
  Accessibility,
  ArrowRight,
  Mail,
  Smartphone,
  Bot,
  Sparkles,
  Award,
  Lock,
  Copy,
  Check,
  Download,
  Share2,
  RefreshCw,
  ExternalLink,
  History,
  Trash2,
  Store,
  Briefcase,
  Building2,
  Stethoscope,
  Scale,
  GraduationCap,
  Dumbbell,
  Palette,
  Code,
  Rocket,
  Package,
  Crown
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { useTranslation } from "react-i18next";
import { useCart } from "@/context/cart-context";
import { useSessionTracking } from "@/hooks/useSessionTracking";
import { useRecordCampaignVisit } from "@workspace/api-client-react";

interface Finding {
  category: string;
  issue: string;
  impact: string;
  priority: "critical" | "important" | "optional";
  howToFix: string;
  passed: boolean;
}

interface GradeResult {
  id: string;
  url: string;
  overallScore: number;
  seoScore: number;
  securityScore: number;
  performanceScore: number;
  keywordsScore: number;
  accessibilityScore: number;
  emailSecurityScore: number;
  mobileScore: number;
  aiReadinessScore?: number;
  aiReadinessBreakdown?: {
    contentAccessibility: number;
    structuredData: number;
    mcpCompliance: number | null;
    crawlability: number;
    webmcp?: number | null;
    agentAccessibility?: number;
  };
  seoCardScore?: number | null;
  canonicalizationScore?: number | null;
  aeoScore?: number | null;
  findings: Finding[];
  shareToken: string | null;
  createdAt: string;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
  ogSiteName?: string | null;
  favicon?: string | null;
}

function getGradeLetter(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function getGradeColor(score: number): string {
  if (score >= 90) return "text-green-400";
  if (score >= 80) return "text-cyan-400";
  if (score >= 70) return "text-yellow-400";
  if (score >= 60) return "text-orange-400";
  return "text-red-400";
}

function ScoreCircle({ score, label, icon: Icon }: { score: number; label: string; icon: any }) {
  const color = getGradeColor(score);
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-20 h-20">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-white/10"
          />
          <motion.circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className={color}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            style={{ strokeDasharray: circumference }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-xl font-bold ${color}`}>{score}</span>
        </div>
      </div>
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <Icon className="w-3 h-3" />
        <span>{label}</span>
      </div>
    </div>
  );
}

interface Vibe2AOffer {
  id: string;
  name: string;
  description: string;
  active: boolean;
  metadata: Record<string, string>;
  prices: {
    id: string;
    unit_amount: number;
    currency: string;
    recurring: { interval: string } | null;
    active: boolean;
  }[];
}

export default function Vibe2A() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<GradeResult | null>(null);
  const recordCampaignVisit = useRecordCampaignVisit();
  const campaignVisitAttempted = useRef(false);
  // Remove the server-injected static prerender block once React has mounted.
  // This prevents content duplication for JS-enabled users while keeping the
  // static HTML visible to search engine crawlers on the initial HTML response.
  useEffect(() => {
    document.getElementById('seo-prerender')?.remove();
  }, []);
  useEffect(() => {
    if (campaignVisitAttempted.current) return;
    campaignVisitAttempted.current = true;

    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source")?.trim();
    const medium = params.get("utm_medium")?.trim();
    const campaign = params.get("utm_campaign")?.trim();
    if (!source || !medium || !campaign) return;

    const content = params.get("utm_content")?.trim() ?? "";
    const dedupeKey = [
      "vibe2a-campaign-visit",
      source,
      medium,
      campaign,
      content,
      window.location.pathname,
    ].join(":");

    try {
      if (window.sessionStorage.getItem(dedupeKey)) return;
      window.sessionStorage.setItem(dedupeKey, "1");
    } catch {
      // Keep attribution available when browser storage is disabled.
    }

    recordCampaignVisit.mutate({
      data: {
        source,
        medium,
        campaign,
        content,
        landingPath: window.location.pathname,
      },
    });
  }, [recordCampaignVisit.mutate]);
  const [copied, setCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [useLighthouse, setUseLighthouse] = useState(false);
  const { setSubscription } = useCart();
  const [useAiReadiness, setUseAiReadiness] = useState(false);
  const [useSeoCard, setUseSeoCard] = useState(false);
  const [forceRefresh, setForceRefresh] = useState(false);
  const [useCanonicalCheck, setUseCanonicalCheck] = useState(false);
  const [useAEOCheck, setUseAEOCheck] = useState(false);
  const [selectedNiche, setSelectedNiche] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<Vibe2AOffer | null>(null);
  const { getSessionData } = useSessionTracking();
  const [showFireworks, setShowFireworks] = useState(false);
  
  const buildLoginUrl = (options?: { returnTo?: string }) => {
    const sessionData = getSessionData();
    const params = new URLSearchParams();
    
    params.set('source', 'vibe2a');
    params.set('returnTo', options?.returnTo || '/portal/dashboard');
    
    if (result?.shareToken) {
      params.set('gradeShareToken', result.shareToken);
    }
    if (result?.url) {
      params.set('websiteUrl', result.url);
    }
    if (result?.shareToken || result?.url) {
      savePendingScan({ shareToken: result.shareToken, url: result.url });
    }
    if (selectedOffer) {
      params.set('offerId', selectedOffer.id);
      params.set('offerName', selectedOffer.name);
    }
    if (selectedNiche) {
      params.set('niche', selectedNiche);
    }
    if (sessionData.clickPath && sessionData.clickPath.length > 0) {
      params.set('clickPath', JSON.stringify(sessionData.clickPath.slice(-20)));
    }
    if (sessionData.pageViews && sessionData.pageViews.length > 0) {
      params.set('pageViews', JSON.stringify(sessionData.pageViews));
    }
    if (sessionData.utmParams && Object.keys(sessionData.utmParams).length > 0) {
      params.set('utmParams', JSON.stringify(sessionData.utmParams));
    }
    if (sessionData.sessionDuration) {
      params.set('sessionDuration', String(sessionData.sessionDuration));
    }
    
    return `/api/login?${params.toString()}`;
  };

  // Fetch Vibe2A offers from Stripe
  const { data: offersData, isLoading: offersLoading, isError: offersError, error: offersErrorData } = useQuery<{ data: Vibe2AOffer[] }>({
    queryKey: ['/api/vibe2a/offers'],
    queryFn: async () => {
      const res = await fetch('/api/vibe2a/offers');
      if (!res.ok) throw new Error('Failed to fetch offers');
      return res.json();
    },
  });

  // Fetch social proof stats: scan count, avg score lift, avg fixes per scan
  const { data: statsData } = useQuery<{ scanCount: number; avgLift: number; avgFixes: number }>({
    queryKey: ['/api/vibe2a/stats'],
    queryFn: async () => {
      const res = await fetch('/api/vibe2a/stats');
      if (!res.ok) return { scanCount: 100, avgLift: 12, avgFixes: 8 };
      return res.json();
    },
    staleTime: 60000, // Cache for 1 minute
  });
  const scanCount = statsData?.scanCount;
  const avgLift = statsData?.avgLift ?? 12;
  const avgFixes = statsData?.avgFixes ?? 8;

  // Mutation to track signup attempts and notify admin
  const signupAttemptMutation = useMutation({
    mutationFn: async (data: { email: string; attemptType: string; selectedOffer?: string; offerId?: string; websiteUrl?: string; niche?: string; source?: string }) => {
      const res = await fetch('/api/vibe2a/signup-attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, source: 'vibe2a' }),
      });
      if (!res.ok) throw new Error('Failed to log signup');
      return res.json();
    },
  });

  const niches = [
    { id: 'local', label: 'Local Business', icon: Store, examples: 'Restaurant, Salon, Contractor' },
    { id: 'ecommerce', label: 'E-Commerce', icon: Briefcase, examples: 'Online Store, Retail' },
    { id: 'realestate', label: 'Real Estate', icon: Building2, examples: 'Agent, Property Listings' },
    { id: 'healthcare', label: 'Healthcare', icon: Stethoscope, examples: 'Clinic, Dentist, Therapist' },
    { id: 'legal', label: 'Legal', icon: Scale, examples: 'Law Firm, Attorney' },
    { id: 'education', label: 'Education', icon: GraduationCap, examples: 'Tutor, Online Course' },
    { id: 'fitness', label: 'Fitness', icon: Dumbbell, examples: 'Gym, Trainer, Wellness' },
    { id: 'agency', label: 'Agency', icon: Palette, examples: 'Marketing, Design, Creative' },
    { id: 'saas', label: 'SaaS / Tech', icon: Code, examples: 'Software, Developer Tools' },
    { id: 'startup', label: 'Startup', icon: Rocket, examples: 'New Venture, MVP' },
  ];
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [websiteAdded, setWebsiteAdded] = useState(false);
  const queryClient = useQueryClient();
  
  // Fetch user's saved websites to check if current URL is already saved
  const { data: savedWebsitesData } = useQuery<{ data: Array<{ id: string; url: string }> }>({
    queryKey: ['user-websites'],
    queryFn: async () => {
      const response = await fetch('/api/user/websites', { credentials: 'include' });
      if (!response.ok) return { data: [] };
      return response.json();
    },
    enabled: !!user,
  });
  
  // Check if current website is already saved
  const isWebsiteAlreadySaved = useMemo(() => {
    if (!result || !savedWebsitesData?.data) return false;
    const normalizedUrl = result.url.replace(/\/$/, '').toLowerCase();
    return savedWebsitesData.data.some(w => w.url.replace(/\/$/, '').toLowerCase() === normalizedUrl);
  }, [result, savedWebsitesData]);
  
  // Mutation to add website to dashboard (for logged-in users)
  const addWebsiteMutation = useMutation({
    mutationFn: async ({ url, gradeId }: { url: string; gradeId: string }) => {
      const response = await fetch("/api/user/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ 
          url,
          name: new URL(url).hostname,
          gradeId
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to add website");
      }
      return response.json();
    },
    onSuccess: () => {
      setWebsiteAdded(true);
      queryClient.invalidateQueries({ queryKey: ['user-websites'] });
      toast({
        title: "Website Added",
        description: "This website has been added to your dashboard for tracking.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update SEO meta tags for Vibe2A page
  useEffect(() => {
    const originalTitle = document.title;
    const originalOgImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
    const originalTwitterImage = document.querySelector('meta[name="twitter:image"]')?.getAttribute('content');
    const originalOgTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    const originalTwitterTitle = document.querySelector('meta[name="twitter:title"]')?.getAttribute('content');
    const originalOgDescription = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
    const originalTwitterDescription = document.querySelector('meta[name="twitter:description"]')?.getAttribute('content');
    const originalDescription = document.querySelector('meta[name="description"]')?.getAttribute('content');
    const originalOgUrl = document.querySelector('meta[property="og:url"]')?.getAttribute('content');

    // Get the base URL for the image
    const baseUrl = window.location.origin;
    const isVibe2AHost = window.location.hostname.includes('vibe2a');
    const vibe2aOgImage = `${baseUrl}/vibe2a-og-image.jpg`;
    const canonicalUrl = isVibe2AHost ? `${baseUrl}/` : `${baseUrl}/vibe2a`;

    // Update title - include AI-era SEO keywords and TriFused connection
    document.title = 'Vibe2A | Free Website Grader by TriFused — SEO, Security & AI Readiness';

    // Update meta tags
    const updateMeta = (selector: string, attribute: string, value: string) => {
      const meta = document.querySelector(selector);
      if (meta) {
        meta.setAttribute(attribute, value);
      }
    };

    // Meta description optimized with high-impact SEO keywords
    const metaDescription = 'Vibe2A by TriFused is a free website grader for SEO, security, performance, accessibility, and AI readiness. Get a report card and actionable fixes in 30 seconds.';

    updateMeta('meta[property="og:image"]', 'content', vibe2aOgImage);
    updateMeta('meta[name="twitter:image"]', 'content', vibe2aOgImage);
    updateMeta('meta[property="og:title"]', 'content', 'Vibe2A | Free Website Grader by TriFused — SEO, Security & AI Readiness');
    updateMeta('meta[name="twitter:title"]', 'content', 'Vibe2A | Free Website Grader by TriFused — SEO, Security & AI Readiness');
    updateMeta('meta[property="og:description"]', 'content', metaDescription);
    updateMeta('meta[name="twitter:description"]', 'content', metaDescription);
    updateMeta('meta[name="description"]', 'content', metaDescription);
    updateMeta('meta[property="og:url"]', 'content', canonicalUrl);

    // Cleanup: restore original meta tags when component unmounts
    return () => {
      document.title = originalTitle;
      if (originalOgImage) updateMeta('meta[property="og:image"]', 'content', originalOgImage);
      if (originalTwitterImage) updateMeta('meta[name="twitter:image"]', 'content', originalTwitterImage);
      if (originalOgTitle) updateMeta('meta[property="og:title"]', 'content', originalOgTitle);
      if (originalTwitterTitle) updateMeta('meta[name="twitter:title"]', 'content', originalTwitterTitle);
      if (originalOgDescription) updateMeta('meta[property="og:description"]', 'content', originalOgDescription);
      if (originalTwitterDescription) updateMeta('meta[name="twitter:description"]', 'content', originalTwitterDescription);
      if (originalDescription) updateMeta('meta[name="description"]', 'content', originalDescription);
      if (originalOgUrl) updateMeta('meta[property="og:url"]', 'content', originalOgUrl);
    };
  }, []);

  const handleCopyResults = async () => {
    if (!result) return;
    const issues = result.findings.filter(f => !f.passed);
    const passes = result.findings.filter(f => f.passed);
    
    const text = `# Website Grade Report for ${result.url}
**Scanned:** ${new Date(result.createdAt).toLocaleString()}

## Overall Score: ${result.overallScore}/100 (Grade: ${getGradeLetter(result.overallScore)})

### Category Scores:
- SEO: ${result.seoScore}/100
- Security: ${result.securityScore}/100
- Performance: ${result.performanceScore}/100
- Keywords: ${result.keywordsScore}/100
- Accessibility: ${result.accessibilityScore}/100
- Email Security: ${result.emailSecurityScore || 0}/100
- Mobile: ${result.mobileScore || 0}/100${result.aiReadinessScore != null ? `
- AI Readiness: ${result.aiReadinessScore}/100` : ''}

${issues.length > 0 ? `## Issues Found (${issues.length}):
${issues.map(f => `
### [${f.category.toUpperCase()}] ${f.issue} (${f.priority})
**Impact:** ${f.impact}
**Fix:** ${f.howToFix}
`).join('')}` : '## No issues found!'}

## Passed Checks (${passes.length}):
${passes.map(f => `- ${f.issue}`).join('\n')}
`;

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied!", description: "Report copied to clipboard for AI" });
  };

  const handleDownloadPDF = async () => {
    if (!result) return;
    try {
      const tokenParam = result.shareToken ? `?shareToken=${encodeURIComponent(result.shareToken)}` : '';
      const response = await fetch(`/api/grade/${result.id}/pdf${tokenParam}`);
      if (!response.ok) throw new Error("Failed to download PDF");
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `website-grade-${result.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      toast({ title: "Error", description: "Failed to download PDF", variant: "destructive" });
    }
  };

  const handleScanAgain = () => {
    setResult(null);
    setUrl("");
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const gradeMutation = useMutation({
    mutationFn: async (websiteUrl: string) => {
      try {
        const response = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: websiteUrl, useLighthouse, useAiReadiness, useSeoCard, forceRefresh, useCanonicalCheck, useAEOCheck }),
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || errorData.message || "Failed to grade website");
        }
        return response.json();
      } catch (err: any) {
        if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
          throw new Error("Network error - please check your connection and try again");
        }
        throw err;
      }
    },
    onSuccess: (data) => {
      setResult(data);
      setUrl(data.url);
      if (data.overallScore >= 90) {
        setShowFireworks(true);
      }
      toast({ title: "Analysis Complete!", description: `Your website scored ${data.overallScore}/100` });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let processedUrl = url.trim();
    if (!processedUrl) return;
    if (!processedUrl.startsWith("http://") && !processedUrl.startsWith("https://")) {
      processedUrl = "https://" + processedUrl;
    }
    setResult(null);
    gradeMutation.mutate(processedUrl);
  };

  const features = [
    { icon: FileText, title: t('vibe2a.seo_analysis'), headline: t('vibe2a.seo_headline'), desc: t('vibe2a.seo_desc') },
    { icon: Shield, title: t('vibe2a.security_check'), headline: t('vibe2a.security_headline'), desc: t('vibe2a.security_desc') },
    { icon: Zap, title: t('vibe2a.performance'), headline: t('vibe2a.performance_headline'), desc: t('vibe2a.performance_desc') },
    { icon: Key, title: t('vibe2a.keywords'), headline: t('vibe2a.keywords_headline'), desc: t('vibe2a.keywords_desc') },
    { icon: Accessibility, title: t('vibe2a.accessibility'), headline: t('vibe2a.accessibility_headline'), desc: t('vibe2a.accessibility_desc') },
    { icon: Mail, title: t('vibe2a.email_security'), headline: t('vibe2a.email_headline'), desc: t('vibe2a.email_desc') },
    { icon: Smartphone, title: t('vibe2a.mobile_ready'), headline: t('vibe2a.mobile_headline'), desc: t('vibe2a.mobile_desc') },
    { icon: Bot, title: t('vibe2a.ai_ready'), headline: t('vibe2a.ai_headline'), desc: t('vibe2a.ai_desc') },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {showFireworks && (
        <Fireworks 
          duration={5000} 
          onComplete={() => setShowFireworks(false)} 
        />
      )}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-cyan-500 flex items-center justify-center">
              <Award className="w-5 h-5 text-slate-900" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-white">Vibe2A</span>
              <a
                href="https://trifused.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors"
                data-testid="link-trifused-nav"
              >
                by TriFused
              </a>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/vibe2a/docs"
              className="text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors"
              data-testid="link-vibe2a-docs-nav"
            >
              Docs
            </a>
            <LanguageSwitcher />
            <Button
              onClick={() => {
                window.location.href = buildLoginUrl();
              }}
              className="bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold"
              data-testid="button-signup-nav"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {t('vibe2a.free_account')}
            </Button>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-16">
        <section className="container mx-auto px-4 text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium mb-6">
              <Award className="w-4 h-4" />
              {t('vibe2a.badge')}
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              {t('vibe2a.title_line1')}
              <span className="block bg-gradient-to-r from-green-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                {t('vibe2a.title_line2')}
              </span>
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-6">
              {t('vibe2a.subtitle')}
            </p>
            
            {/* Social Proof Layer — order: outcome → proof → process */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10">
                <span className="text-green-400 font-bold">+{avgLift}</span>
                <span className="text-slate-400 text-sm">Avg Score Lift</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10">
                <span className="text-cyan-400 font-bold">{scanCount !== undefined ? `${scanCount}+` : '100+'}</span>
                <span className="text-slate-400 text-sm">Sites Graded</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10">
                <span className="text-purple-400 font-bold">{avgFixes}+</span>
                <span className="text-slate-400 text-sm">Fixes Per Scan</span>
              </div>
              <div className="hidden md:flex items-center gap-3 text-slate-500 text-sm">
                <span className="px-2 py-1 rounded bg-white/5">Lighthouse</span>
                <span className="px-2 py-1 rounded bg-white/5">Core Web Vitals</span>
                <span className="px-2 py-1 rounded bg-white/5">DMARC</span>
                <span className="px-2 py-1 rounded bg-white/5">AI Crawlers</span>
              </div>
            </div>
          </motion.div>

          {!result && !gradeMutation.isPending && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="max-w-4xl mx-auto mb-10"
            >
              <Vibe2AExplainer />
            </motion.div>
          )}

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-2xl mx-auto"
          >
            <div className="flex gap-3 p-2 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10">
              <div className="flex-1 relative">
                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  type="text"
                  inputMode="url"
                  autoCapitalize="off"
                  autoCorrect="off"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                  placeholder={t('vibe2a.placeholder')}
                  className="pl-12 h-14 bg-transparent border-0 text-white text-lg placeholder:text-slate-500 focus-visible:ring-0"
                  data-testid="input-url"
                />
              </div>
              <Button
                type="submit"
                disabled={gradeMutation.isPending || !url.trim()}
                className="h-14 px-8 bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold text-lg rounded-xl"
                data-testid="button-analyze"
              >
                {gradeMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5 mr-2" />
                    {t('vibe2a.analyze')}
                  </>
                )}
              </Button>
            </div>
            <div className="flex items-center justify-center gap-4 mt-4 flex-wrap">
              <button
                type="button"
                onClick={() => setUseLighthouse(!useLighthouse)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  useLighthouse 
                    ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-400' 
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:border-white/20'
                }`}
                data-testid="checkbox-lighthouse"
              >
                <Zap className="w-4 h-4" />
                <span>{t('vibe2a.deep_scan')}</span>
                {useLighthouse && <CheckCircle2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setUseAiReadiness(!useAiReadiness)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  useAiReadiness 
                    ? 'bg-green-500/20 border border-green-500/50 text-green-400' 
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:border-white/20'
                }`}
                data-testid="checkbox-ai-readiness"
              >
                <Bot className="w-4 h-4" />
                <span>{t('vibe2a.ai_readiness')}</span>
                {useAiReadiness && <CheckCircle2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setUseSeoCard(!useSeoCard)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  useSeoCard 
                    ? 'bg-purple-500/20 border border-purple-500/50 text-purple-400' 
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:border-white/20'
                }`}
                data-testid="checkbox-seo-card"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Card</span>
                {useSeoCard && <CheckCircle2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setForceRefresh(!forceRefresh)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  forceRefresh 
                    ? 'bg-orange-500/20 border border-orange-500/50 text-orange-400' 
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:border-white/20'
                }`}
                data-testid="checkbox-force-refresh"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t('vibe2a.force_refresh')}</span>
                {forceRefresh && <CheckCircle2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setUseCanonicalCheck(!useCanonicalCheck)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  useCanonicalCheck
                    ? 'bg-yellow-500/20 border border-yellow-500/50 text-yellow-400'
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:border-white/20'
                }`}
                data-testid="checkbox-canonical-check"
              >
                <Globe className="w-4 h-4" />
                <span>Redirect Health</span>
                {useCanonicalCheck && <CheckCircle2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setUseAEOCheck(!useAEOCheck)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  useAEOCheck
                    ? 'bg-purple-500/20 border border-purple-500/50 text-purple-400'
                    : 'bg-white/5 border border-white/10 text-slate-400 hover:border-white/20'
                }`}
                data-testid="checkbox-aeo-check"
              >
                <Sparkles className="w-4 h-4" />
                <span>AEO Readiness · Beta</span>
                {useAEOCheck && <CheckCircle2 className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-slate-500 text-center mt-2">
              {useLighthouse && useAiReadiness && useSeoCard ? "Full scan with all checks enabled" : 
               useLighthouse && useAiReadiness ? "Full scan enabled (takes longer)" : 
               useLighthouse && useSeoCard ? "Performance + SEO Card scan enabled" :
               useAiReadiness && useSeoCard ? "AI readiness + SEO Card check enabled" :
               useLighthouse ? "Performance scan enabled" : 
               useAiReadiness ? "AI readiness check enabled" : 
               useSeoCard ? "SEO Card compliance check enabled" :
               t('vibe2a.scan_hint')}
            </p>
          </motion.form>
        </section>

        <AnimatePresence mode="wait">
          {gradeMutation.isPending && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="container mx-auto px-4 mb-16"
            >
              <div className="max-w-2xl mx-auto text-center py-16">
                <div className="relative w-32 h-32 mx-auto mb-8">
                  <motion.div
                    className="absolute inset-0 rounded-full border-4 border-cyan-500/20"
                  />
                  <motion.div
                    className="absolute inset-0 rounded-full border-4 border-transparent border-t-cyan-500"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.div
                    className="absolute inset-4 rounded-full border-4 border-transparent border-t-green-500"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Search className="w-8 h-8 text-cyan-400" />
                  </div>
                </div>
                <motion.h3
                  className="text-2xl font-bold text-white mb-3"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  Analyzing Your Website
                </motion.h3>
                <p className="text-slate-400 mb-6">
                  Scanning SEO, security, performance, accessibility, and AI-readiness...
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {["SEO", "Security", "Performance", "Keywords", "Accessibility", "Email", "Mobile", "AI"].map((item, index) => (
                    <motion.span
                      key={item}
                      className="px-3 py-1 rounded-full bg-white/5 text-xs text-slate-400 border border-white/10"
                      initial={{ opacity: 0.3 }}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: index * 0.15 }}
                    >
                      {item}
                    </motion.span>
                  ))}
                </div>
              </div>
            </motion.section>
          )}

          {result && !gradeMutation.isPending && (
            <motion.section
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="container mx-auto px-4 mb-16"
            >
              <div className="max-w-4xl mx-auto">
                {/* Add Website Card - Hidden if already saved */}
                {!isWebsiteAlreadySaved && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="mb-4 p-4 bg-gradient-to-r from-green-500/10 via-cyan-500/10 to-green-500/10 rounded-2xl border border-green-500/20"
                  >
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                          <Sparkles className="w-5 h-5 text-green-400" />
                        </div>
                        <div>
                          <p className="text-white font-medium">Add this website to your account</p>
                          <p className="text-slate-400 text-sm">Track scores over time, get AI recommendations & more</p>
                        </div>
                      </div>
                      {user ? (
                        websiteAdded ? (
                          <div className="flex items-center gap-2 text-green-400 px-4 py-2">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="font-medium">Website Added</span>
                          </div>
                        ) : (
                          <Button
                            onClick={() => addWebsiteMutation.mutate({ url: result.url, gradeId: result.id })}
                            disabled={addWebsiteMutation.isPending}
                            className="bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold whitespace-nowrap"
                            data-testid="button-add-website-dashboard"
                          >
                            {addWebsiteMutation.isPending ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Adding...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 mr-2" />
                                Add to Dashboard
                              </>
                            )}
                          </Button>
                        )
                      ) : (
                        <Button
                          onClick={() => {
                            signupAttemptMutation.mutate({
                              email: '',
                              attemptType: 'add_website_cta',
                              selectedOffer: selectedOffer?.name,
                              offerId: selectedOffer?.id,
                              websiteUrl: result?.url,
                              niche: selectedNiche || undefined,
                            });
                            window.location.href = buildLoginUrl();
                          }}
                          className="bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold whitespace-nowrap"
                          data-testid="button-add-website-signup"
                        >
                          <Sparkles className="w-4 h-4 mr-2" />
                          Sign Up Free
                        </Button>
                      )}
                    </div>
                  </motion.div>
                )}

                <div className="bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 p-8">
                <div className="text-center mb-8">
                  <p className="text-slate-400 text-sm mb-1">{result.url}</p>
                  <p className="text-slate-500 text-xs mb-2">Scanned: {new Date(result.createdAt).toLocaleString()}</p>
                  <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br from-white/10 to-white/5 mb-4">
                    <span className={`text-6xl font-bold ${getGradeColor(result.overallScore)}`}>
                      {getGradeLetter(result.overallScore)}
                    </span>
                  </div>
                  <p className="text-2xl font-semibold text-white">{result.overallScore}/100</p>
                </div>

                <div className="grid grid-cols-4 md:grid-cols-8 gap-4 mb-8">
                  <ScoreCircle score={result.seoScore} label="SEO" icon={FileText} />
                  <ScoreCircle score={result.securityScore} label="Security" icon={Shield} />
                  <ScoreCircle score={result.performanceScore} label="Speed" icon={Zap} />
                  <ScoreCircle score={result.keywordsScore} label="Keywords" icon={Key} />
                  <ScoreCircle score={result.accessibilityScore} label="A11y" icon={Accessibility} />
                  <ScoreCircle score={result.emailSecurityScore || 0} label="Email" icon={Mail} />
                  <ScoreCircle score={result.mobileScore || 0} label="Mobile" icon={Smartphone} />
                  {result.aiReadinessScore != null && (
                    <ScoreCircle score={result.aiReadinessScore} label="AI" icon={Bot} />
                  )}
                  {result.aiReadinessBreakdown?.webmcp != null && (
                    <ScoreCircle score={result.aiReadinessBreakdown.webmcp} label="WebMCP" icon={Bot} />
                  )}
                  {result.aiReadinessBreakdown?.agentAccessibility != null && (
                    <ScoreCircle score={result.aiReadinessBreakdown.agentAccessibility} label="Agent A11y" icon={Accessibility} />
                  )}
                  {result.seoCardScore != null && (
                    <ScoreCircle score={result.seoCardScore} label="Card" icon={ExternalLink} />
                  )}
                  {result.canonicalizationScore != null && (
                    <ScoreCircle score={result.canonicalizationScore} label="Redirects" icon={RefreshCw} />
                  )}
                  {result.aeoScore != null && (
                    <ScoreCircle score={result.aeoScore} label="AEO · Beta" icon={Sparkles} />
                  )}
                </div>

                {result.aiReadinessBreakdown && (
                  <div className="mb-6 p-4 bg-gradient-to-br from-green-500/10 to-cyan-500/10 rounded-xl border border-green-500/20">
                    <div className="flex items-center gap-2 text-sm mb-3">
                      <Bot className="w-4 h-4 text-green-400" />
                      <span className="font-medium text-white">AI Readiness Breakdown</span>
                      <span className="text-xs text-slate-400">(Lighthouse Agentic Browsing)</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {[
                        { label: "Content Access.", score: result.aiReadinessBreakdown.contentAccessibility, desc: "SSR / semantic HTML" },
                        { label: "Structured Data", score: result.aiReadinessBreakdown.structuredData, desc: "JSON-LD / OpenGraph" },
                        { label: "MCP Server", score: result.aiReadinessBreakdown.mcpCompliance ?? null, desc: result.aiReadinessBreakdown.mcpCompliance == null ? "Not detected (optional)" : "/.well-known/mcp" },
                        { label: "Crawlability", score: result.aiReadinessBreakdown.crawlability, desc: "robots.txt / llms.txt" },
                        ...(result.aiReadinessBreakdown.webmcp !== undefined ? [{ label: "WebMCP", score: result.aiReadinessBreakdown.webmcp, desc: result.aiReadinessBreakdown.webmcp == null ? "Not detected (optional)" : "Browser agent tools" }] : []),
                        ...(result.aiReadinessBreakdown.agentAccessibility != null ? [{ label: "Agent Access.", score: result.aiReadinessBreakdown.agentAccessibility, desc: "ARIA landmarks / alt text" }] : []),
                      ].map(({ label, score, desc }) => (
                        <div key={label} className="p-2 bg-black/30 rounded-lg">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs text-slate-400 truncate">{label}</p>
                            {score == null ? (
                                    <span className="text-xs font-medium ml-1 text-muted-foreground">N/A</span>
                                  ) : (
                                    <span className={`text-sm font-bold ml-1 ${score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{score}</span>
                                  )}
                          </div>
                          <p className="text-[10px] text-slate-500">{desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-8">
                  <SocialPreviewCard
                    key={result.id}
                    url={result.url}
                    ogTitle={result.ogTitle}
                    ogDescription={result.ogDescription}
                    ogImage={result.ogImage}
                    ogSiteName={result.ogSiteName}
                    favicon={result.favicon}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-8">
                  {result.findings.slice(0, 6).map((finding, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 p-4 rounded-xl ${
                        finding.passed ? "bg-green-500/10" : "bg-red-500/10"
                      }`}
                    >
                      {finding.passed ? (
                        <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                      ) : finding.priority === "critical" ? (
                        <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-white text-sm font-medium">{finding.issue}</p>
                        <p className="text-slate-400 text-xs">{finding.impact}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 justify-center mb-6">
                  <Button
                    onClick={handleCopyResults}
                    variant="outline"
                    className="gap-2 border-white/20 text-white hover:bg-white/10"
                    data-testid="button-copy-results"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? "Copied!" : "Copy for AI"}
                  </Button>
                  <Button
                    onClick={handleDownloadPDF}
                    variant="outline"
                    className="gap-2 border-white/20 text-white hover:bg-white/10"
                    data-testid="button-download-pdf"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </Button>
                  {result.shareToken && (
                    <>
                      <Button
                        onClick={() => window.location.href = `/report/${result.shareToken}`}
                        variant="outline"
                        className="gap-2 border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
                        data-testid="button-view-report"
                      >
                        <ExternalLink className="w-4 h-4" />
                        View Report
                      </Button>
                      <Button
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/report/${result.shareToken}`;
                          const tweetText = `My site scored ${result.overallScore}/100 on Vibe2A! Check your website's SEO, security & AI readiness:`;
                          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
                        }}
                        variant="outline"
                        className="gap-2 border-white/20 text-white hover:bg-white/10"
                        data-testid="button-share-x"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                        Share on X
                      </Button>
                      <Button
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/report/${result.shareToken}`;
                          window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
                        }}
                        variant="outline"
                        className="gap-2 border-white/20 text-white hover:bg-white/10"
                        data-testid="button-share-linkedin"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                        LinkedIn
                      </Button>
                      <Button
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/report/${result.shareToken}`;
                          navigator.clipboard.writeText(shareUrl);
                          setShareCopied(true);
                          setTimeout(() => setShareCopied(false), 2000);
                          toast({ title: "Share link copied!", description: "Anyone with this link can view the report" });
                        }}
                        variant="outline"
                        className="gap-2 border-white/20 text-white hover:bg-white/10"
                        data-testid="button-share-link"
                      >
                        {shareCopied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                        {shareCopied ? "Copied!" : "Copy Link"}
                      </Button>
                    </>
                  )}
                  <Button
                    onClick={handleScanAgain}
                    variant="outline"
                    className="gap-2 border-white/20 text-white hover:bg-white/10"
                    data-testid="button-scan-again"
                  >
                    <RefreshCw className="w-4 h-4" />
                    New Scan
                  </Button>
                  <Button
                    onClick={() => {
                      gradeMutation.mutate(result.url);
                    }}
                    disabled={gradeMutation.isPending}
                    className="gap-2 bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900"
                    data-testid="button-force-rescan"
                  >
                    {gradeMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    Force Rescan
                  </Button>
                </div>

                <div className="mt-8 p-6 bg-white/5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-2 mb-4">
                    <Search className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-lg font-semibold text-white">Rescan Website</h3>
                  </div>
                  <div className="flex gap-3 mb-4">
                    <Input
                      type="text"
                      inputMode="url"
                      autoCapitalize="off"
                      autoCorrect="off"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="Enter URL to scan..."
                      className="flex-1 h-12 bg-white/5 border-white/10 text-white placeholder:text-slate-500"
                      data-testid="input-rescan-url"
                    />
                    <Button
                      onClick={() => {
                        let processedUrl = url.trim();
                        if (!processedUrl) return;
                        if (!processedUrl.startsWith("http://") && !processedUrl.startsWith("https://")) {
                          processedUrl = "https://" + processedUrl;
                        }
                        gradeMutation.mutate(processedUrl);
                      }}
                      disabled={gradeMutation.isPending || !url.trim()}
                      className="h-12 px-6 bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold"
                      data-testid="button-rescan"
                    >
                      {gradeMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Search className="w-4 h-4 mr-2" />
                          Scan
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {["FDIC", "SEC", "ADA", "PCI", "FCA", "GDPR"].map((label) => (
                      <span
                        key={label}
                        className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-slate-400"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">Free tool - Results are for informational purposes only</p>
                </div>

                <div className="mt-10 p-6 bg-gradient-to-r from-purple-500/10 via-cyan-500/10 to-green-500/10 rounded-2xl border border-cyan-500/20">
                  <div className="text-center mb-6">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-400 text-sm font-medium mb-4">
                      <Bot className="w-4 h-4" />
                      AI-Powered Analysis
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">
                      Get Your Personalized "Vibe to A" Plan
                    </h3>
                    <p className="text-slate-400 max-w-lg mx-auto">
                      Select your industry and our AI will generate tailored recommendations to improve your website based on your scan results.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
                    {niches.map((niche) => {
                      const Icon = niche.icon;
                      const isSelected = selectedNiche === niche.id;
                      return (
                        <button
                          key={niche.id}
                          onClick={() => setSelectedNiche(isSelected ? null : niche.id)}
                          className={`p-3 rounded-xl border transition-all text-left ${
                            isSelected
                              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20 hover:text-white'
                          }`}
                          data-testid={`niche-${niche.id}`}
                        >
                          <Icon className={`w-5 h-5 mb-2 ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
                          <div className="font-medium text-sm">{niche.label}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{niche.examples}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col items-center gap-4">
                    <Button
                      onClick={() => {
                        window.location.href = buildLoginUrl({ returnTo: '/portal/dashboard?aiAnalysis=true' });
                      }}
                      size="lg"
                      className="bg-gradient-to-r from-purple-500 via-cyan-500 to-green-500 hover:from-purple-400 hover:via-cyan-400 hover:to-green-400 text-slate-900 font-semibold px-8"
                      data-testid="button-ai-analysis-signup"
                    >
                      <Sparkles className="w-5 h-5 mr-2" />
                      {selectedNiche ? `Get AI Recommendations for ${niches.find(n => n.id === selectedNiche)?.label}` : 'Sign Up for AI Analysis'}
                    </Button>
                    <p className="text-xs text-slate-500">
                      Free signup • 100 tokens included • Build on Replit
                    </p>
                  </div>
                </div>

                <div className="mt-8 p-6 md:p-8 bg-slate-950/60 rounded-2xl border border-white/10 text-center">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-4">
                    <Sparkles className="w-3.5 h-3.5" />
                    {t('vibe2a.trifused_result_label')}
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3">
                    {t('vibe2a.trifused_result_title')}
                  </h3>
                  <p className="text-slate-400 max-w-2xl mx-auto mb-6">
                    {t('vibe2a.trifused_result_desc')}
                  </p>
                  <a
                    href="https://trifused.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 transition-colors font-medium"
                    data-testid="link-trifused-help"
                  >
                    {t('vibe2a.trifused_result_cta')}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <section className="container mx-auto px-4 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl font-bold text-white mb-6">{t('vibe2a.social_proof_title')}</h2>
            {/* Stats order: outcome → proof → process */}
            <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto">
              <div>
                <div className="text-3xl md:text-4xl font-bold text-green-400 mb-1">+{avgLift}</div>
                <p className="text-sm text-slate-400">{t('vibe2a.avg_improvement')}</p>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-cyan-400 mb-1">{scanCount !== undefined ? `${scanCount}+` : '100+'}</div>
                <p className="text-sm text-slate-400">{t('vibe2a.sites_analyzed')}</p>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-purple-400 mb-1">{avgFixes}+</div>
                <p className="text-sm text-slate-400">{t('vibe2a.actionable_rate')}</p>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="container mx-auto px-4 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-white mb-4">{t('vibe2a.comprehensive_title')}</h2>
            <p className="text-slate-400">{t('vibe2a.comprehensive_subtitle')}</p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="p-6 bg-white/5 rounded-2xl border border-white/10 hover:border-cyan-500/30 transition-colors"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-cyan-500/20 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-1">{feature.title}</h3>
                  <p className="text-sm text-cyan-400 mb-2">{feature.headline}</p>
                  <p className="text-sm text-slate-400">{feature.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section className="container mx-auto px-4 mb-16" aria-label="Example Vibe2A report and CLI">
          <div className="max-w-5xl mx-auto rounded-2xl border border-white/10 bg-slate-900/70 p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-1">
                  Example Report &amp; Agent Workflow
                </p>
                <h2 className="text-2xl md:text-3xl font-bold text-white">
                  See What Vibe2A Returns in 30 Seconds
                </h2>
              </div>
              <a
                href="/vibe2a/docs"
                className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
                data-testid="link-vibe2a-docs-example"
              >
                Read CLI &amp; MCP Docs
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-5 font-mono text-xs md:text-sm text-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-slate-400">https://example.com</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-semibold">
                    Grade B · 84/100
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="rounded-lg bg-white/5 p-2">
                    <div className="text-green-400 font-bold">90</div>
                    <div className="text-[11px] text-slate-400">SEO</div>
                  </div>
                  <div className="rounded-lg bg-white/5 p-2">
                    <div className="text-yellow-400 font-bold">75</div>
                    <div className="text-[11px] text-slate-400">Security</div>
                  </div>
                  <div className="rounded-lg bg-white/5 p-2">
                    <div className="text-cyan-400 font-bold">88</div>
                    <div className="text-[11px] text-slate-400">Perf</div>
                  </div>
                  <div className="rounded-lg bg-white/5 p-2">
                    <div className="text-cyan-400 font-bold">82</div>
                    <div className="text-[11px] text-slate-400">AI Ready</div>
                  </div>
                </div>
                <div className="space-y-2 pt-1">
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
                    <div className="text-amber-300 font-semibold">[IMPORTANT] Missing Content-Security-Policy header</div>
                    <div className="text-slate-400 mt-1">Fix: Add a Content-Security-Policy response header restricting script, style, and frame sources.</div>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
                    <div className="text-amber-300 font-semibold">[IMPORTANT] No llms.txt file found</div>
                    <div className="text-slate-400 mt-1">Fix: Publish /llms.txt at the site root summarizing your product and linking key pages.</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/90 border border-white/10 p-5 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Run Vibe2A from Your Terminal or Claude Code
                  </h3>
                  <p className="text-sm text-slate-400 mb-4">
                    Grade any live deploy without leaving your editor, gate CI with <code className="text-cyan-300">--fail-under</code>, or let Claude Code call <code className="text-cyan-300">grade_site</code> and <code className="text-cyan-300">get_issue_fix</code> automatically.
                  </p>
                  <div className="space-y-3 font-mono text-xs md:text-sm">
                    <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                      <div className="text-slate-400 text-[11px] mb-1">CLI Quick Start</div>
                      <code className="text-green-400">npx vibe2a grade yourdomain.com --fail-under 80</code>
                    </div>
                    <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                      <div className="text-slate-400 text-[11px] mb-1">Claude Code MCP Install</div>
                      <code className="text-cyan-300">claude mcp add vibe2a -- npx -y vibe2a mcp</code>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-400 pt-2 border-t border-white/10">
                  <a href="/vibe2a/docs" className="text-cyan-300 hover:underline">Plain-HTML Docs</a>
                  <span>·</span>
                  <a href="/vibe2a/docs.md" className="text-cyan-300 hover:underline">Markdown (.md)</a>
                  <span>·</span>
                  <a href="/llms.txt" className="text-cyan-300 hover:underline">llms.txt</a>
                  <span>·</span>
                  <a href="https://trifused.com" className="text-slate-300 hover:text-white">Built by TriFused</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 mb-16">
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center p-6 bg-white/5 rounded-2xl border border-white/10"
            >
              <div className="text-4xl mb-4">⚡</div>
              <h3 className="text-xl font-bold text-white mb-2">{t('vibe2a.value_instant_title')}</h3>
              <p className="text-slate-400">{t('vibe2a.value_instant_desc')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-center p-6 bg-white/5 rounded-2xl border border-white/10"
            >
              <div className="text-4xl mb-4">🎯</div>
              <h3 className="text-xl font-bold text-white mb-2">{t('vibe2a.value_actionable_title')}</h3>
              <p className="text-slate-400">{t('vibe2a.value_actionable_desc')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-center p-6 bg-white/5 rounded-2xl border border-white/10"
            >
              <div className="text-4xl mb-4">🤖</div>
              <h3 className="text-xl font-bold text-white mb-2">{t('vibe2a.value_ai_title')}</h3>
              <p className="text-slate-400">{t('vibe2a.value_ai_desc')}</p>
            </motion.div>
          </div>
        </section>

        <section className="container mx-auto px-4 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto text-center py-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">{t('vibe2a.final_cta_title')}</h2>
            <p className="text-lg text-slate-400 mb-8">{t('vibe2a.final_cta_subtitle')}</p>
            <Button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              size="lg"
              className="bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold px-8"
              data-testid="button-final-cta"
            >
              <Search className="w-5 h-5 mr-2" />
              {t('vibe2a.analyze')}
            </Button>
          </motion.div>
        </section>

        <section className="container mx-auto px-4 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-4xl mx-auto bg-gradient-to-r from-green-500/20 via-cyan-500/20 to-blue-500/20 rounded-3xl border border-cyan-500/20 p-8 md:p-12 text-center"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 font-heading italic">
              {t('vibe2a.join_protocol')}
            </h2>
            <p className="text-lg text-slate-300 mb-8 max-w-xl mx-auto">
              {t('vibe2a.join_subtitle')}
            </p>
            <div className="grid md:grid-cols-2 gap-8 mb-8 max-w-3xl mx-auto text-left">
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_vibe')}</span>
                </li>
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_dashboards')}</span>
                </li>
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_health')}</span>
                </li>
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_monitoring')}</span>
                </li>
              </ul>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_api')}</span>
                </li>
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_portal')}</span>
                </li>
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_support')}</span>
                </li>
                <li className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>{t('vibe2a.benefit_insights')}</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                onClick={() => {
                  const clickId = `anon-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                  signupAttemptMutation.mutate({
                    email: `${clickId}@visitor.vibe2a.com`,
                    attemptType: 'signup_click',
                    selectedOffer: selectedOffer?.name,
                    offerId: selectedOffer?.id,
                    niche: selectedNiche || undefined,
                    websiteUrl: result?.url,
                    source: 'vibe2a_cta',
                  });
                  window.location.href = buildLoginUrl();
                }}
                className="bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-400 hover:to-cyan-400 text-slate-900 font-semibold px-8"
                data-testid="button-signup-cta"
              >
                <ArrowRight className="w-5 h-5 mr-2" />
                {t('vibe2a.create_account')}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  window.location.href = buildLoginUrl();
                }}
                className="border-white/20 text-white hover:bg-white/10"
                data-testid="button-login-cta"
              >
                <Lock className="w-5 h-5 mr-2" />
                {t('vibe2a.sign_in')}
              </Button>
            </div>
            <p className="text-sm text-slate-500 mt-4">{t('vibe2a.signup_hint')}</p>
          </motion.div>
        </section>

        {/* Vibe2A Offers Section */}
        <section className="container mx-auto px-4 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-4xl mx-auto"
          >
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-medium mb-4">
                <Crown className="w-4 h-4" />
                Premium Offers
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
                Upgrade Your Experience
              </h2>
              <p className="text-slate-400">
                Choose a plan that fits your needs and unlock advanced features
              </p>
            </div>

            {/* Loading State */}
            {offersLoading && (
              <div className="flex justify-center items-center py-12" data-testid="offers-loading">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
                <span className="ml-3 text-slate-400">Loading offers...</span>
              </div>
            )}

            {/* Error State */}
            {offersError && (
              <div className="text-center py-8 px-4 bg-red-500/10 border border-red-500/20 rounded-xl" data-testid="offers-error">
                <p className="text-red-400 mb-2">Unable to load offers at this time.</p>
                <p className="text-slate-500 text-sm">Please try again later or contact support.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLocation('/contact')}
                  className="mt-4 border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  Contact Support
                </Button>
              </div>
            )}

            {/* Offers List */}
            {offersData?.data && offersData.data.length > 0 && (
              <>
              <div className="grid md:grid-cols-2 gap-6">
                {offersData.data.slice(0, 2).map((offer, index) => {
                  const primaryPrice = offer.prices.find(p => p.active) || offer.prices[0];
                  const isRecurring = primaryPrice?.recurring;
                  const priceAmount = primaryPrice?.unit_amount ? (primaryPrice.unit_amount / 100).toFixed(2) : '0';
                  const isSelected = selectedOffer?.id === offer.id;
                  
                  return (
                    <motion.div
                      key={offer.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                      className={`relative p-6 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border-purple-500/50 scale-[1.02]'
                          : 'bg-white/5 border-white/10 hover:border-purple-500/30 hover:bg-white/10'
                      }`}
                      onClick={() => setSelectedOffer(isSelected ? null : offer)}
                      data-testid={`offer-card-${offer.id}`}
                    >
                      {index === 0 && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                          <span className="px-3 py-1 bg-gradient-to-r from-purple-500 to-cyan-500 text-slate-900 text-xs font-bold rounded-full">
                            POPULAR
                          </span>
                        </div>
                      )}
                      
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-3 rounded-xl ${isSelected ? 'bg-purple-500/20' : 'bg-white/10'}`}>
                            <Package className={`w-6 h-6 ${isSelected ? 'text-purple-400' : 'text-cyan-400'}`} />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-white">{offer.name}</h3>
                            <span className="text-xs text-green-400 font-medium px-2 py-0.5 bg-green-500/20 rounded-full">Active</span>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="p-1 bg-purple-500 rounded-full">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                      
                      <p className="text-slate-400 text-sm mb-4 min-h-[40px]">
                        {offer.description || 'Access to premium Vibe2A features and tools'}
                      </p>
                      
                      <div className="flex items-baseline gap-1 mb-4">
                        <span className="text-3xl font-bold text-white">${priceAmount}</span>
                        {isRecurring && (
                          <span className="text-slate-400 text-sm">/ {isRecurring.interval}</span>
                        )}
                        {!isRecurring && (
                          <span className="text-slate-400 text-sm">one-time</span>
                        )}
                      </div>
                      
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOffer(offer);
                          // Log offer click with unique tracking ID
                          const clickId = `offer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                          signupAttemptMutation.mutate({
                            email: `${clickId}@visitor.vibe2a.com`,
                            attemptType: 'offer_click',
                            selectedOffer: offer.name,
                            offerId: offer.id,
                            source: 'vibe2a_offer_card',
                          });
                          // Add to cart as subscription
                          const price = offer.prices[0];
                          if (price) {
                            setSubscription({
                              priceId: price.id,
                              productId: offer.id,
                              productName: offer.name,
                              unitAmount: price.unit_amount,
                              currency: price.currency,
                              type: 'subscription',
                              quantity: 1,
                              recurring: price.recurring ? { interval: price.recurring.interval } : undefined,
                            });
                            toast({
                              title: "Added to cart",
                              description: `${offer.name} added to your cart`,
                            });
                          }
                          // Navigate to store to view cart
                          setLocation('/store');
                        }}
                        className={`w-full ${
                          isSelected
                            ? 'bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-slate-900'
                            : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                        data-testid={`offer-select-${offer.id}`}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Get Started
                      </Button>
                    </motion.div>
                  );
                })}
              </div>
              
              <p className="text-center text-xs text-slate-500 mt-6">
                Powered by Stripe
              </p>
              </>
            )}
          </motion.div>
        </section>

        <section className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <div className="text-4xl font-bold text-cyan-400 mb-2">17+</div>
              <p className="text-slate-400">{t('vibe2a.metrics_analyzed')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <div className="text-4xl font-bold text-green-400 mb-2">100</div>
              <p className="text-slate-400">{t('vibe2a.free_tokens')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <div className="text-4xl font-bold text-blue-400 mb-2">AI</div>
              <p className="text-slate-400">{t('vibe2a.ai_scoring')}</p>
            </motion.div>
          </div>
        </section>
      </main>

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
            <a 
              href="/terms" 
              className="hover:text-white transition-colors"
              data-testid="link-terms"
            >
              Terms & Conditions
            </a>
            <a 
              href="/privacy" 
              className="hover:text-white transition-colors"
              data-testid="link-privacy"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </footer>
      
      <CookieConsent />
    </div>
  );
}
