import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

const assetBase = `${import.meta.env.BASE_URL}public-objects/vibe2a`;
const videoUrl = `${assetBase}/report-card-explainer-20261203.mp4`;
const posterUrl = `${assetBase}/report-card-explainer-20261203.jpg`;
const loadError = "The explainer couldn’t load. You can still scan your website using the form below.";

/** The separate one-year campaign film is intentionally not used here. */
export function Vibe2AExplainer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!started) return;
    const video = videoRef.current;
    if (!video) return;
    void video.play().catch(() => {
      setError(video.error ? loadError : "Playback didn’t start automatically. Use the video’s play control to continue.");
    });
  }, [started]);

  return (
    <div data-testid="vibe2a-explainer">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl shadow-cyan-500/10">
        {started ? (
          <video
            ref={videoRef}
            src={videoUrl}
            poster={posterUrl}
            controls
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Vibe2A website report card explainer"
            aria-describedby="vibe2a-explainer-description"
            className="h-full w-full object-contain"
            onPlay={() => setError(null)}
            onError={() => setError(loadError)}
            data-testid="vibe2a-explainer-video"
          />
        ) : (
          <button
            type="button"
            onClick={() => { setError(null); setStarted(true); }}
            className="group relative block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-cyan-400"
            aria-label="Play the Vibe2A website report card explainer"
            data-testid="play-vibe2a-explainer"
          >
            <img
              src={posterUrl}
              alt="Vibe2A website report card explainer"
              width={1280}
              height={720}
              className="h-full w-full object-contain"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/15 transition-colors group-hover:bg-transparent">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/30 transition-transform group-hover:scale-110">
                <Play className="ml-1 h-7 w-7" fill="currentColor" aria-hidden="true" />
              </span>
            </span>
          </button>
        )}
      </div>
      {error && <p role="status" className="mt-3 text-sm text-amber-300">{error}</p>}
      <p id="vibe2a-explainer-description" className="mt-3 text-sm text-slate-400">
        See how website scores become findings and fixes. AI readiness is an optional check;
        example results are illustrative, not a prediction of search rankings or AI visibility.
      </p>
    </div>
  );
}
