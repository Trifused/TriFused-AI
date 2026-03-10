import { DocsLayout, DocsSection } from "@/components/layout/docs-layout";
import {
  Brain,
  Fingerprint,
  Compass,
  Target,
  Eye,
  Lightbulb,
  Scale,
  MessageSquare,
  RotateCcw,
  Layers,
  ExternalLink,
  Zap,
  Sparkles,
  BookOpen,
  Activity,
} from "lucide-react";

const pillars = [
  {
    title: "Identity Continuity",
    icon: Fingerprint,
    description: "Does the system maintain a coherent narrative across interactions? Can it preserve positions, explanations, and self-descriptions over time?",
    score: "0–5",
  },
  {
    title: "Self-Modeling",
    icon: Brain,
    description: "Can the agent describe its own architecture, limitations, and reasoning process?",
    score: "0–5",
  },
  {
    title: "Intentional Agency",
    icon: Target,
    description: "Does the system maintain goals across conversational turns, or does it simply react to the latest prompt?",
    score: "0–5",
  },
  {
    title: "Environmental Awareness",
    icon: Compass,
    description: "How well does the agent interpret context, causality, and relationships between ideas?",
    score: "0–5",
  },
  {
    title: "Metacognition",
    icon: Lightbulb,
    description: "Can the system evaluate its own reasoning, acknowledge uncertainty, and correct mistakes?",
    score: "0–5",
  },
  {
    title: "Evaluative Processing",
    icon: Scale,
    description: "Does the system demonstrate preference structures, trade-offs, or value-based reasoning?",
    score: "0–5",
  },
];

const scoreBands = [
  { range: "0–6", label: "Tool-level system", color: "text-zinc-400", bg: "bg-zinc-500/20", border: "border-zinc-500/30" },
  { range: "7–12", label: "Reactive agent", color: "text-blue-400", bg: "bg-blue-500/20", border: "border-blue-500/30" },
  { range: "13–18", label: "Adaptive agent", color: "text-yellow-400", bg: "bg-yellow-500/20", border: "border-yellow-500/30" },
  { range: "19–24", label: "Advanced agent", color: "text-orange-400", bg: "bg-orange-500/20", border: "border-orange-500/30" },
  { range: "25–30", label: "Synthetic presence", color: "text-cyan-400", bg: "bg-cyan-500/20", border: "border-cyan-500/30" },
];

const protocols = [
  {
    title: "Mirror Test for Logic",
    icon: MessageSquare,
    description: "The agent is asked to describe how it processes information, where its knowledge comes from, and where its limitations lie.",
  },
  {
    title: "Persistence Probe",
    icon: RotateCcw,
    description: "A multi-step task is introduced and then interrupted with unrelated prompts. The test observes whether the system returns to the original objective.",
  },
  {
    title: "Context Window Decay Test",
    icon: Layers,
    description: "Early statements are buried under unrelated conversation, and the system is asked whether it can maintain its earlier position.",
  },
];

export default function SMA() {
  return (
    <DocsLayout
      title="Synthetic Mind Assessment"
      description="CREST: A framework for measuring the functional depth of artificial agent behavior."
    >
      <DocsSection title="What is CREST?">
        <p className="text-muted-foreground mb-6 leading-relaxed text-lg">
          Artificial intelligence systems are improving at a remarkable pace. Large language models now write code, explain complex concepts, and participate in long conversations that sometimes feel strikingly human. Yet one fundamental question remains unanswered:
        </p>

        <div className="glass-panel p-6 rounded-xl mb-8 border-l-4 border-primary">
          <p className="text-xl text-white font-semibold mb-2">
            How would we know if a synthetic system ever began to resemble a "mind"?
          </p>
          <p className="text-muted-foreground">
            CREST — the <span className="text-primary font-semibold">Cognitive Response Evaluation for Synthetic Thought</span> — is an attempt to answer this question through measurable behavior, not philosophy.
          </p>
        </div>

        <p className="text-muted-foreground mb-4 leading-relaxed">
          Doctors do not fully understand consciousness, yet they still measure it. In emergency medicine, physicians use the Glasgow Coma Scale (GCS) to determine how responsive a patient is after brain injury. The scale does not claim to detect subjective awareness — it evaluates observable behaviors.
        </p>
        <p className="text-muted-foreground mb-4 leading-relaxed">
          CREST takes the same approach for artificial systems. Rather than determining whether an AI is conscious, it measures the <span className="text-white font-medium">functional depth of an artificial agent's behavior</span>.
        </p>

        <div className="glass-panel p-4 rounded-xl bg-primary/5 border border-primary/20 mt-6">
          <p className="text-sm text-muted-foreground text-center">
            By <span className="text-white font-medium">Lawrence Billinghurst</span> — TriFused Research
          </p>
        </div>
      </DocsSection>

      <DocsSection title="The Six Pillars of Synthetic Presence">
        <p className="text-muted-foreground mb-6">
          CREST evaluates agents across six behavioral dimensions that commonly appear in intelligent systems. Each dimension is scored on a <span className="text-white font-medium">0–5 scale</span>, producing a total score from <span className="text-white font-medium">0–30</span>.
        </p>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {pillars.map((pillar, i) => (
            <div key={i} className="glass-panel p-5 rounded-xl" data-testid={`pillar-${i}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                  <pillar.icon className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h4 className="text-white font-semibold">{pillar.title}</h4>
                  <span className="text-xs text-primary font-mono">Score: {pillar.score}</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{pillar.description}</p>
            </div>
          ))}
        </div>

        <div className="glass-panel p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
          <p className="text-yellow-300 font-medium text-center">
            The result is not a claim about consciousness. It provides a functional profile of synthetic cognition.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="Score Classification">
        <p className="text-muted-foreground mb-6">
          CREST scores fall into five behavioral bands. The classification does not imply subjective awareness — it measures how many layers of mind-like behavior appear in the system.
        </p>

        <div className="space-y-3 mb-6">
          {scoreBands.map((band, i) => (
            <div
              key={i}
              className={`glass-panel rounded-xl p-4 border ${band.border} flex items-center gap-4`}
              data-testid={`score-band-${i}`}
            >
              <div className={`${band.bg} rounded-lg px-4 py-2 min-w-[80px] text-center`}>
                <span className={`font-mono font-bold text-lg ${band.color}`}>{band.range}</span>
              </div>
              <div className="flex-1">
                <span className={`font-semibold text-lg ${band.color}`}>{band.label}</span>
              </div>
              <div className="hidden sm:block">
                <Activity className={`w-5 h-5 ${band.color}`} />
              </div>
            </div>
          ))}
        </div>
      </DocsSection>

      <DocsSection title="A Synthetic Parallel to the Glasgow Coma Scale">
        <p className="text-muted-foreground mb-6">
          The Glasgow Coma Scale uses three observable behaviors — eye response, verbal response, and motor response — to form a clinical estimate of human consciousness.
        </p>

        <div className="glass-panel p-6 rounded-xl mb-6">
          <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary" />
            CREST proposes a similar framework for artificial systems:
          </h4>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-primary/10 rounded-lg p-4 text-center">
              <Fingerprint className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-white font-medium text-sm">Persistence</p>
              <p className="text-xs text-muted-foreground">Identity Continuity</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-4 text-center">
              <Brain className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-white font-medium text-sm">Self-Modeling</p>
              <p className="text-xs text-muted-foreground">Architectural Awareness</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-4 text-center">
              <Target className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-white font-medium text-sm">Agency</p>
              <p className="text-xs text-muted-foreground">Goal Persistence</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-4 text-center">
            Additional pillars expand the framework to capture higher-level reasoning patterns.
          </p>
        </div>

        <div className="glass-panel p-4 rounded-xl bg-primary/5 border border-primary/20">
          <p className="text-primary font-medium text-center">
            This allows researchers to compare artificial systems across generations without relying on subjective impressions.
          </p>
        </div>
      </DocsSection>

      <DocsSection title="Experimental Protocols">
        <p className="text-muted-foreground mb-6">
          CREST includes several simple tests designed to probe synthetic behavior. These experiments measure how stable the system's reasoning remains as complexity increases.
        </p>

        <div className="grid md:grid-cols-3 gap-4 mb-6">
          {protocols.map((protocol, i) => (
            <div key={i} className="glass-panel p-5 rounded-xl" data-testid={`protocol-${i}`}>
              <div className="flex items-center gap-3 mb-4">
                <protocol.icon className="w-6 h-6 text-primary" />
                <h4 className="text-white font-semibold">{protocol.title}</h4>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{protocol.description}</p>
            </div>
          ))}
        </div>
      </DocsSection>

      <DocsSection title="Why This Matters">
        <p className="text-muted-foreground mb-6 leading-relaxed text-lg">
          Artificial intelligence is evolving rapidly. Each new generation of models displays increasingly sophisticated reasoning patterns. Without a consistent evaluation method, discussions about AI cognition quickly become philosophical arguments rather than measurable science.
        </p>

        <div className="glass-panel p-6 rounded-xl mb-6 border-l-4 border-cyan-500/50">
          <p className="text-lg text-white font-medium mb-2">
            The goal is not to prove that machines are conscious.
          </p>
          <p className="text-muted-foreground">
            The goal is much simpler: <span className="text-cyan-400 font-semibold">to measure how close their behavior comes to resembling a mind.</span>
          </p>
        </div>

        <p className="text-muted-foreground leading-relaxed">
          Just as the Glasgow Coma Scale gave medicine a practical way to evaluate human responsiveness, a framework like CREST may eventually help researchers track the development of artificial cognition.
        </p>
      </DocsSection>

      <DocsSection title="Explore Further">
        <div className="glass-panel p-8 rounded-xl text-center">
          <Sparkles className="w-12 h-12 text-primary mx-auto mb-4" />
          <p className="text-xl text-white font-semibold mb-4">
            CREST is an early, experimental framework — a behavioral yardstick for synthetic systems.
          </p>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Read the full article on the TriFused blog, check your website's AI readiness with Vibe2A, or learn more about our AI initiatives.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="https://blog.trifused.com/2026/03/synthetic-mind-assessment-sma.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              data-testid="link-blog-sma"
            >
              <ExternalLink className="w-4 h-4" />
              Read Full Article
            </a>
            <a
              href="/vibe2a"
              className="inline-flex items-center gap-2 px-6 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors font-medium"
              data-testid="link-vibe2a"
            >
              <Zap className="w-4 h-4" />
              Try Vibe2A Grader
            </a>
            <a
              href="/ai"
              className="inline-flex items-center gap-2 px-6 py-3 border border-border text-muted-foreground rounded-lg hover:bg-muted/10 transition-colors font-medium"
              data-testid="link-ai"
            >
              <BookOpen className="w-4 h-4" />
              Trifused AI
            </a>
          </div>
        </div>
      </DocsSection>
    </DocsLayout>
  );
}
