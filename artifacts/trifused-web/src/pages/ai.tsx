import { DocsLayout, DocsSection } from "@/components/layout/docs-layout";
import AIChatWidget from "@/components/AIChatWidget";
import { 
  Brain, 
  Code, 
  BookOpen, 
  Shield, 
  Library, 
  Users, 
  Rocket, 
  Eye,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Zap,
  Terminal,
  FileText,
  AlertTriangle,
  Lock,
  Building2,
  TrendingUp,
  Server,
  Cpu,
  MessageCircle
} from "lucide-react";

interface AISystem {
  name: string;
  description: string;
}

interface TrainingTrack {
  title: string;
  icon: any;
  items: string[];
}

const llmSystems: AISystem[] = [
  { name: "OpenAI (GPT models)", description: "GPT-4, GPT-4o, and latest iterations" },
  { name: "Anthropic (Claude)", description: "Claude 3.5 Sonnet, Opus, and Haiku" },
  { name: "Google (Gemini)", description: "Gemini Pro, Ultra, and Flash" },
  { name: "Meta (LLaMA)", description: "Open-weight foundation models" },
  { name: "Open-source models", description: "Mistral, Mixtral, Qwen, and others" },
];

const platforms: AISystem[] = [
  { name: "Replit", description: "AI-powered development and deployment" },
  { name: "Lovable", description: "AI app builder with natural language" },
  { name: "Cursor", description: "AI-first code editor" },
  { name: "Self-hosted", description: "Local inference environments" },
];

const vibeCodingPrinciples = [
  "AI accelerates exploration",
  "Humans keep architectural control",
  "Code remains inspectable, testable, and ownable",
  "Rapid prototyping with iterative refinement",
  "Human-in-the-loop decision making",
  "Clear handoff from AI suggestion → human intent",
];

const trainingTracks: TrainingTrack[] = [
  {
    title: "Foundations",
    icon: BookOpen,
    items: [
      "What LLMs are (and aren't)",
      "Prompting vs architecture",
      "AI failure modes & hallucinations",
      "Data privacy & leakage risks",
    ],
  },
  {
    title: "Builder Training",
    icon: Code,
    items: [
      "AI-assisted coding workflows",
      "API usage patterns",
      "Guardrails & validation layers",
      "Using multiple models safely",
    ],
  },
  {
    title: "Business & Ops",
    icon: Building2,
    items: [
      "AI for productivity (not replacement)",
      "Risk, compliance, and audit considerations",
      "Vendor lock-in avoidance",
      "Cost controls & usage monitoring",
    ],
  },
];

const ethicsPrinciples = [
  { icon: Eye, text: "Explainable" },
  { icon: FileText, text: "Auditable" },
  { icon: CheckCircle2, text: "Optional" },
  { icon: Users, text: "User-controlled" },
];

const stances = [
  "We don't train models on private user content",
  "We don't claim AI \"understands\" anything",
  "We disclose when AI is used",
  "We design for human override, always",
];

const resourceCategories = [
  "AI model comparisons",
  "Dev tool reviews",
  "Prompt patterns (good & bad)",
  "Security & compliance notes",
  "Open-source AI projects",
  "Research papers worth reading",
];

const targetAudience = [
  { icon: Code, text: "Developers & builders" },
  { icon: Building2, text: "Small businesses" },
  { icon: Shield, text: "Security & compliance professionals" },
  { icon: Sparkles, text: "Curious technologists" },
  { icon: Users, text: "People who want clarity instead of hype" },
];

const roadmap = [
  { icon: Zap, text: "Guided AI workflows" },
  { icon: Terminal, text: "Model-agnostic playgrounds" },
  { icon: TrendingUp, text: "AI readiness scoring" },
  { icon: BookOpen, text: "Training tracks by role" },
  { icon: Users, text: "Community-shared patterns & lessons learned" },
];

export default function AI() {
  return (
    <DocsLayout 
      title="Trifused AI"
      description="Practical AI. Clear Terms. Real Training. Builder Resources."
    >
      <DocsSection title="What Trifused AI Is">
        <p className="text-muted-foreground mb-6 leading-relaxed text-lg">
          Trifused AI is a curated hub for understanding, using, and building with modern AI systems—without the buzzwords, lock-in, or confusion.
        </p>
        
        <div className="glass-panel p-6 rounded-xl mb-8 border-l-4 border-primary">
          <p className="text-lg text-white">
            This isn't a single model or a black-box product. It's an <span className="text-primary font-semibold">information + training + tooling ecosystem</span> designed for builders, operators, and business owners who want to use AI responsibly and effectively.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="AI Systems We Track & Use">
        <p className="text-muted-foreground mb-6">
          We actively follow and work with multiple AI platforms so users understand capabilities, tradeoffs, and risks—not just marketing claims.
        </p>
        
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="glass-panel p-5 rounded-xl">
            <div className="flex items-center gap-3 mb-4">
              <Brain className="w-6 h-6 text-primary" />
              <h3 className="text-lg font-semibold text-white">Large Language Models (LLMs)</h3>
            </div>
            <ul className="space-y-3">
              {llmSystems.map((system, i) => (
                <li key={i} className="flex items-start gap-2" data-testid={`llm-${i}`}>
                  <Cpu className="w-4 h-4 text-primary mt-1 shrink-0" />
                  <div>
                    <span className="text-white font-medium">{system.name}</span>
                    <span className="text-muted-foreground text-sm ml-2">— {system.description}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="glass-panel p-5 rounded-xl">
            <div className="flex items-center gap-3 mb-4">
              <Server className="w-6 h-6 text-primary" />
              <h3 className="text-lg font-semibold text-white">AI Development Platforms</h3>
            </div>
            <ul className="space-y-3">
              {platforms.map((platform, i) => (
                <li key={i} className="flex items-start gap-2" data-testid={`platform-${i}`}>
                  <Terminal className="w-4 h-4 text-primary mt-1 shrink-0" />
                  <div>
                    <span className="text-white font-medium">{platform.name}</span>
                    <span className="text-muted-foreground text-sm ml-2">— {platform.description}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="glass-panel p-4 rounded-xl bg-primary/5 border border-primary/20">
          <p className="text-primary font-medium text-center">
            We treat AI systems as tools, not authorities.
          </p>
        </div>
      </DocsSection>

      <DocsSection title='What "Vibe Coding" Means at Trifused'>
        <div className="glass-panel p-6 rounded-xl mb-6 border-l-4 border-yellow-500/50">
          <p className="text-lg text-white font-medium mb-2">
            Vibe coding is <span className="text-yellow-400">not</span> "AI writes everything."
          </p>
          <p className="text-muted-foreground">
            It's a workflow where AI accelerates exploration while humans maintain control.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {vibeCodingPrinciples.map((principle, i) => (
            <div key={i} className="flex items-center gap-3 glass-panel p-4 rounded-lg" data-testid={`vibe-principle-${i}`}>
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
              <span className="text-white">{principle}</span>
            </div>
          ))}
        </div>
        
        <div className="glass-panel p-4 rounded-xl bg-orange-500/10 border border-orange-500/20">
          <p className="text-orange-300 font-medium text-center">
            If you can't explain what the AI generated, it doesn't ship.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="Training & Learning Resources">
        <p className="text-muted-foreground mb-6">
          We provide plain-language training for people at different levels. Training is practical, scenario-based, and tool-agnostic.
        </p>
        
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {trainingTracks.map((track, i) => (
            <div key={i} className="glass-panel p-5 rounded-xl" data-testid={`training-${track.title.toLowerCase().replace(/\s+/g, '-')}`}>
              <div className="flex items-center gap-3 mb-4">
                <track.icon className="w-6 h-6 text-primary" />
                <h3 className="text-lg font-semibold text-white">{track.title}</h3>
              </div>
              <ul className="space-y-2">
                {track.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm">
                    <span className="text-primary mt-1">•</span>
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DocsSection>

      <DocsSection title="Terms, Transparency & AI Ethics">
        <p className="text-muted-foreground mb-6">
          Trifused believes AI systems should be:
        </p>
        
        <div className="flex flex-wrap gap-3 mb-6">
          {ethicsPrinciples.map((principle, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-2 glass-panel rounded-full" data-testid={`ethics-${i}`}>
              <principle.icon className="w-4 h-4 text-primary" />
              <span className="text-white font-medium">{principle.text}</span>
            </div>
          ))}
        </div>
        
        <div className="glass-panel p-5 rounded-xl mb-6">
          <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Our Stance
          </h4>
          <ul className="space-y-3">
            {stances.map((stance, i) => (
              <li key={i} className="flex items-start gap-3" data-testid={`stance-${i}`}>
                <Lock className="w-4 h-4 text-green-400 mt-1 shrink-0" />
                <span className="text-muted-foreground">{stance}</span>
              </li>
            ))}
          </ul>
        </div>
        
        <div className="glass-panel p-4 rounded-xl bg-primary/5 border border-primary/20">
          <p className="text-primary font-medium text-center">
            AI is an assistant—not an authority, decision-maker, or owner.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="Resource Library">
        <p className="text-muted-foreground mb-6">
          A growing, curated set of links and tools:
        </p>
        
        <div className="grid md:grid-cols-2 gap-3 mb-6">
          {resourceCategories.map((category, i) => (
            <div key={i} className="flex items-center gap-3 glass-panel p-4 rounded-lg" data-testid={`resource-${i}`}>
              <Library className="w-5 h-5 text-primary shrink-0" />
              <span className="text-white">{category}</span>
            </div>
          ))}
        </div>
        
        <div className="glass-panel p-4 rounded-xl bg-green-500/10 border border-green-500/20">
          <p className="text-green-300 font-medium text-center">
            No affiliate spam. No pay-to-rank lists.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="Who This Is For">
        <div className="grid md:grid-cols-2 gap-3 mb-6">
          {targetAudience.map((audience, i) => (
            <div key={i} className="flex items-center gap-3 glass-panel p-4 rounded-lg" data-testid={`audience-${i}`}>
              <audience.icon className="w-5 h-5 text-primary shrink-0" />
              <span className="text-white">{audience.text}</span>
            </div>
          ))}
        </div>
        
        <div className="glass-panel p-4 rounded-xl border-l-4 border-primary">
          <p className="text-white font-medium">
            If you want AI explained like an adult conversation—this is for you.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="Ask Ellen">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <p className="text-muted-foreground">
              Have questions about AI, vibe coding, or our services? Ellen is here to help.
            </p>
          </div>
        </div>
        <AIChatWidget />
      </DocsSection>

      <DocsSection title="What's Coming">
        <div className="grid md:grid-cols-2 gap-3 mb-6">
          {roadmap.map((item, i) => (
            <div key={i} className="flex items-center gap-3 glass-panel p-4 rounded-lg" data-testid={`roadmap-${i}`}>
              <item.icon className="w-5 h-5 text-cyan-400 shrink-0" />
              <span className="text-muted-foreground">{item.text}</span>
            </div>
          ))}
        </div>
      </DocsSection>

      <DocsSection title="Bottom Line">
        <div className="glass-panel p-8 rounded-xl text-center">
          <Sparkles className="w-12 h-12 text-primary mx-auto mb-4" />
          <p className="text-xl text-white font-semibold mb-4">
            Trifused AI exists to make AI useful, understandable, and accountable.
          </p>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            This page will be continuously updated by our research agent as new AI developments, tools, and best practices emerge. Stay informed with real-time, curated insights.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="/vibe2a"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              data-testid="link-vibe2a"
            >
              <Zap className="w-4 h-4" />
              Try Vibe2A Grader
            </a>
            <a 
              href="/docs"
              className="inline-flex items-center gap-2 px-6 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors font-medium"
              data-testid="link-docs"
            >
              <BookOpen className="w-4 h-4" />
              View Documentation
            </a>
          </div>
        </div>
      </DocsSection>
    </DocsLayout>
  );
}
