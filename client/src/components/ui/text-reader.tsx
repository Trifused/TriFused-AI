import { useState, useEffect, useCallback, useRef } from "react";
import { Volume2, VolumeX, Pause, Play, SkipForward, Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";

interface TextReaderProps {
  contentRef: React.RefObject<HTMLElement | null>;
}

const LANG_VOICE_MAP: Record<string, string> = {
  en: "en",
  zh: "zh",
  nl: "nl",
  de: "de",
  fr: "fr",
  el: "el",
  ru: "ru",
  ur: "ur",
  ja: "ja",
};

export function TextReader({ contentRef }: TextReaderProps) {
  const { t, i18n } = useTranslation();
  const [isReading, setIsReading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [rate, setRate] = useState(1);
  const [progress, setProgress] = useState(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const sectionsRef = useRef<string[]>([]);
  const currentSectionRef = useRef(0);

  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  const extractText = useCallback((): string[] => {
    if (!contentRef.current) return [];
    const sections = contentRef.current.querySelectorAll("[data-reader-section]");
    if (sections.length > 0) {
      return Array.from(sections).map((s) => {
        const clone = s.cloneNode(true) as HTMLElement;
        clone.querySelectorAll("svg, button, [aria-hidden]").forEach((el) => el.remove());
        return (clone.textContent || "").replace(/\s+/g, " ").trim();
      }).filter(Boolean);
    }
    const clone = contentRef.current.cloneNode(true) as HTMLElement;
    clone.querySelectorAll("svg, button, [aria-hidden]").forEach((el) => el.remove());
    const text = (clone.textContent || "").replace(/\s+/g, " ").trim();
    const chunks: string[] = [];
    const sentences = text.split(/(?<=[.!?])\s+/);
    let chunk = "";
    for (const sentence of sentences) {
      if ((chunk + " " + sentence).length > 300 && chunk) {
        chunks.push(chunk.trim());
        chunk = sentence;
      } else {
        chunk = chunk ? chunk + " " + sentence : sentence;
      }
    }
    if (chunk.trim()) chunks.push(chunk.trim());
    return chunks;
  }, [contentRef]);

  const stopReading = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsReading(false);
    setIsPaused(false);
    setProgress(0);
    currentSectionRef.current = 0;
  }, []);

  const speakSection = useCallback(
    (index: number) => {
      const sections = sectionsRef.current;
      if (index >= sections.length) {
        setIsReading(false);
        setIsPaused(false);
        setProgress(100);
        return;
      }

      currentSectionRef.current = index;
      setProgress(Math.round((index / sections.length) * 100));

      const utterance = new SpeechSynthesisUtterance(sections[index]);
      utterance.rate = rate;
      utterance.lang = LANG_VOICE_MAP[i18n.language] || "en";

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = utterance.lang;
      const voice = voices.find((v) => v.lang.startsWith(langPrefix));
      if (voice) utterance.voice = voice;

      utterance.onend = () => {
        speakSection(index + 1);
      };

      utterance.onerror = (e) => {
        if (e.error !== "canceled") {
          speakSection(index + 1);
        }
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [rate, i18n.language]
  );

  const startReading = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const sections = extractText();
    if (sections.length === 0) return;
    sectionsRef.current = sections;
    currentSectionRef.current = 0;
    setIsReading(true);
    setIsPaused(false);
    speakSection(0);
  }, [supported, extractText, speakSection]);

  const togglePause = useCallback(() => {
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [isPaused]);

  const skipSection = useCallback(() => {
    window.speechSynthesis.cancel();
    speakSection(currentSectionRef.current + 1);
  }, [speakSection]);

  useEffect(() => {
    return () => {
      if (supported) window.speechSynthesis.cancel();
    };
  }, [supported]);

  useEffect(() => {
    if (isReading && !isPaused) {
      window.speechSynthesis.cancel();
      speakSection(currentSectionRef.current);
    }
  }, [rate]);

  if (!supported) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2" data-testid="text-reader">
      <AnimatePresence>
        {showControls && isReading && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="glass-panel rounded-xl p-3 border border-primary/30 mb-2 min-w-[200px]"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-muted-foreground">{t("sma.reader_speed", "Speed")}</span>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.25"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="flex-1 accent-primary h-1"
                data-testid="reader-speed-slider"
              />
              <span className="text-xs text-primary font-mono w-8">{rate}x</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-1">
              <div
                className="bg-primary rounded-full h-1 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        {isReading && (
          <>
            <button
              onClick={togglePause}
              className="p-2 bg-primary/20 rounded-full border border-primary/30 hover:bg-primary/30 transition-colors"
              data-testid="button-reader-pause"
              title={isPaused ? t("sma.reader_resume", "Resume") : t("sma.reader_pause", "Pause")}
            >
              {isPaused ? (
                <Play className="w-4 h-4 text-primary" />
              ) : (
                <Pause className="w-4 h-4 text-primary" />
              )}
            </button>
            <button
              onClick={skipSection}
              className="p-2 bg-primary/20 rounded-full border border-primary/30 hover:bg-primary/30 transition-colors"
              data-testid="button-reader-skip"
              title={t("sma.reader_skip", "Skip")}
            >
              <SkipForward className="w-4 h-4 text-primary" />
            </button>
            <button
              onClick={() => setShowControls(!showControls)}
              className="p-2 bg-primary/20 rounded-full border border-primary/30 hover:bg-primary/30 transition-colors"
              data-testid="button-reader-settings"
              title={t("sma.reader_settings", "Settings")}
            >
              <Settings2 className="w-4 h-4 text-primary" />
            </button>
          </>
        )}

        <button
          onClick={isReading ? stopReading : startReading}
          className={`p-3 rounded-full border transition-all shadow-lg ${
            isReading
              ? "bg-red-500/20 border-red-500/30 hover:bg-red-500/30"
              : "bg-primary/20 border-primary/30 hover:bg-primary/30"
          }`}
          data-testid="button-reader-toggle"
          title={isReading ? t("sma.reader_stop", "Stop reading") : t("sma.reader_start", "Read aloud")}
        >
          {isReading ? (
            <VolumeX className="w-5 h-5 text-red-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-primary" />
          )}
        </button>
      </div>
    </div>
  );
}
