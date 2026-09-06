import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { DocsLayout, DocsSection } from "@/components/layout/docs-layout";
import { TextReader } from "@/components/ui/text-reader";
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

export default function SMA() {
  const { t } = useTranslation();
  const contentRef = useRef<HTMLDivElement>(null);

  const pillars = [
    {
      titleKey: "sma.pillar_identity",
      icon: Fingerprint,
      descKey: "sma.pillar_identity_desc",
      score: "0–5",
    },
    {
      titleKey: "sma.pillar_self",
      icon: Brain,
      descKey: "sma.pillar_self_desc",
      score: "0–5",
    },
    {
      titleKey: "sma.pillar_agency",
      icon: Target,
      descKey: "sma.pillar_agency_desc",
      score: "0–5",
    },
    {
      titleKey: "sma.pillar_env",
      icon: Compass,
      descKey: "sma.pillar_env_desc",
      score: "0–5",
    },
    {
      titleKey: "sma.pillar_meta",
      icon: Lightbulb,
      descKey: "sma.pillar_meta_desc",
      score: "0–5",
    },
    {
      titleKey: "sma.pillar_eval",
      icon: Scale,
      descKey: "sma.pillar_eval_desc",
      score: "0–5",
    },
  ];

  const scoreBands = [
    { range: "0–6", labelKey: "sma.band_tool", color: "text-zinc-400", bg: "bg-zinc-500/20", border: "border-zinc-500/30" },
    { range: "7–12", labelKey: "sma.band_reactive", color: "text-blue-400", bg: "bg-blue-500/20", border: "border-blue-500/30" },
    { range: "13–18", labelKey: "sma.band_adaptive", color: "text-yellow-400", bg: "bg-yellow-500/20", border: "border-yellow-500/30" },
    { range: "19–24", labelKey: "sma.band_advanced", color: "text-orange-400", bg: "bg-orange-500/20", border: "border-orange-500/30" },
    { range: "25–30", labelKey: "sma.band_synthetic", color: "text-cyan-400", bg: "bg-cyan-500/20", border: "border-cyan-500/30" },
  ];

  const protocols = [
    {
      titleKey: "sma.protocol_mirror",
      icon: MessageSquare,
      descKey: "sma.protocol_mirror_desc",
    },
    {
      titleKey: "sma.protocol_persistence",
      icon: RotateCcw,
      descKey: "sma.protocol_persistence_desc",
    },
    {
      titleKey: "sma.protocol_context",
      icon: Layers,
      descKey: "sma.protocol_context_desc",
    },
  ];

  return (
    <DocsLayout
      title={t("sma.title")}
      description={t("sma.description")}
    >
      <div ref={contentRef}>
        <DocsSection title={t("sma.what_is_crest")}>
          <div data-reader-section>
            <p className="text-muted-foreground mb-6 leading-relaxed text-lg">
              {t("sma.intro")}
            </p>

            <div className="glass-panel p-6 rounded-xl mb-8 border-l-4 border-primary">
              <p className="text-xl text-white font-semibold mb-2">
                {t("sma.central_question")}
              </p>
              <p className="text-muted-foreground">
                {t("sma.crest_definition_prefix")} <span className="text-primary font-semibold">{t("sma.crest_definition_name")}</span> {t("sma.crest_definition_suffix")}
              </p>
            </div>

            <p className="text-muted-foreground mb-4 leading-relaxed">
              {t("sma.gcs_intro")}
            </p>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              {t("sma.crest_approach_prefix")} <span className="text-white font-medium">{t("sma.crest_approach_highlight")}</span>{t("sma.crest_approach_suffix")}
            </p>

            <div className="glass-panel p-4 rounded-xl bg-primary/5 border border-primary/20 mt-6">
              <p className="text-sm text-muted-foreground text-center">
                <span className="text-white font-medium">{t("sma.by_author")}</span>
              </p>
            </div>
          </div>
        </DocsSection>

        <DocsSection title={t("sma.six_pillars")}>
          <div data-reader-section>
            <p className="text-muted-foreground mb-6">
              {t("sma.six_pillars_intro_prefix")} <span className="text-white font-medium">{t("sma.six_pillars_intro_scale")}</span>{t("sma.six_pillars_intro_suffix")} <span className="text-white font-medium">{t("sma.six_pillars_intro_total")}</span>.
            </p>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              {pillars.map((pillar, i) => (
                <div key={i} className="glass-panel p-5 rounded-xl" data-testid={`pillar-${i}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                      <pillar.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-white font-semibold">{t(pillar.titleKey)}</h4>
                      <span className="text-xs text-primary font-mono">{t("sma.score_label")}: {pillar.score}</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t(pillar.descKey)}</p>
                </div>
              ))}
            </div>

            <div className="glass-panel p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
              <p className="text-yellow-300 font-medium text-center">
                {t("sma.not_consciousness")}
              </p>
            </div>
          </div>
        </DocsSection>

        <DocsSection title={t("sma.score_classification")}>
          <div data-reader-section>
            <p className="text-muted-foreground mb-6">
              {t("sma.score_intro")}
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
                    <span className={`font-semibold text-lg ${band.color}`}>{t(band.labelKey)}</span>
                  </div>
                  <div className="hidden sm:block">
                    <Activity className={`w-5 h-5 ${band.color}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DocsSection>

        <DocsSection title={t("sma.gcs_parallel")}>
          <div data-reader-section>
            <p className="text-muted-foreground mb-6">
              {t("sma.gcs_parallel_intro")}
            </p>

            <div className="glass-panel p-6 rounded-xl mb-6">
              <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Eye className="w-5 h-5 text-primary" />
                {t("sma.crest_framework")}
              </h4>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-primary/10 rounded-lg p-4 text-center">
                  <Fingerprint className="w-6 h-6 text-primary mx-auto mb-2" />
                  <p className="text-white font-medium text-sm">{t("sma.persistence")}</p>
                  <p className="text-xs text-muted-foreground">{t("sma.identity_continuity")}</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-4 text-center">
                  <Brain className="w-6 h-6 text-primary mx-auto mb-2" />
                  <p className="text-white font-medium text-sm">{t("sma.self_modeling")}</p>
                  <p className="text-xs text-muted-foreground">{t("sma.architectural_awareness")}</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-4 text-center">
                  <Target className="w-6 h-6 text-primary mx-auto mb-2" />
                  <p className="text-white font-medium text-sm">{t("sma.agency")}</p>
                  <p className="text-xs text-muted-foreground">{t("sma.goal_persistence")}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                {t("sma.additional_pillars")}
              </p>
            </div>

            <div className="glass-panel p-4 rounded-xl bg-primary/5 border border-primary/20">
              <p className="text-primary font-medium text-center">
                {t("sma.compare_systems")}
              </p>
            </div>
          </div>
        </DocsSection>

        <DocsSection title={t("sma.experimental_protocols")}>
          <div data-reader-section>
            <p className="text-muted-foreground mb-6">
              {t("sma.protocols_intro")}
            </p>

            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {protocols.map((protocol, i) => (
                <div key={i} className="glass-panel p-5 rounded-xl" data-testid={`protocol-${i}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <protocol.icon className="w-6 h-6 text-primary" />
                    <h4 className="text-white font-semibold">{t(protocol.titleKey)}</h4>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t(protocol.descKey)}</p>
                </div>
              ))}
            </div>
          </div>
        </DocsSection>

        <DocsSection title={t("sma.why_matters")}>
          <div data-reader-section>
            <p className="text-muted-foreground mb-6 leading-relaxed text-lg">
              {t("sma.why_matters_intro")}
            </p>

            <div className="glass-panel p-6 rounded-xl mb-6 border-l-4 border-cyan-500/50">
              <p className="text-lg text-white font-medium mb-2">
                {t("sma.goal_not_prove")}
              </p>
              <p className="text-muted-foreground">
                {t("sma.goal_measure_prefix")} <span className="text-cyan-400 font-semibold">{t("sma.goal_measure_highlight")}</span>
              </p>
            </div>

            <p className="text-muted-foreground leading-relaxed">
              {t("sma.gcs_closing")}
            </p>
          </div>
        </DocsSection>

        <DocsSection title={t("sma.explore_further")}>
          <div data-reader-section>
            <div className="glass-panel p-8 rounded-xl text-center">
              <Sparkles className="w-12 h-12 text-primary mx-auto mb-4" />
              <p className="text-xl text-white font-semibold mb-4">
                {t("sma.explore_closing")}
              </p>
              <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
                {t("sma.explore_subtitle")}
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
                  {t("sma.read_article")}
                </a>
                <a
                  href="/vibe2a"
                  className="inline-flex items-center gap-2 px-6 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors font-medium"
                  data-testid="link-vibe2a"
                >
                  <Zap className="w-4 h-4" />
                  {t("sma.try_vibe2a")}
                </a>
                <a
                  href="/ai"
                  className="inline-flex items-center gap-2 px-6 py-3 border border-border text-muted-foreground rounded-lg hover:bg-muted/10 transition-colors font-medium"
                  data-testid="link-ai"
                >
                  <BookOpen className="w-4 h-4" />
                  {t("sma.trifused_ai")}
                </a>
              </div>
            </div>
          </div>
        </DocsSection>
      </div>

      <TextReader contentRef={contentRef} />
    </DocsLayout>
  );
}
