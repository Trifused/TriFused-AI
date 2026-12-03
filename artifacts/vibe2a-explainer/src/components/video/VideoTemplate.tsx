/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import { useEffect, useRef } from 'react';
import { VideoCanvas, VideoPausedContext, type VideoAspectRatio, useVideoPlayer } from '@/lib/video';
import { AnimatePresence, motion } from 'framer-motion';
import { HookScene, ChecksScene, ReportScene, FindingsScene, AiScene, OutroScene } from './Scenes';

export const SCENE_DURATIONS = { hook: 4300, checks: 4300, report: 5350, findings: 5350, ai: 3250, outro: 2450 };
const SCENE_COMPONENTS: Record<string, React.ComponentType> = {
  hook: HookScene, checks: ChecksScene, report: ReportScene, findings: FindingsScene, ai: AiScene, outro: OutroScene,
};
const VIDEO_ASPECT_RATIO: VideoAspectRatio = '16:9';
const SCENE_START_SEC: Record<string, number> = (() => {
  const out: Record<string, number> = {}; let c = 0;
  for (const [k, ms] of Object.entries(SCENE_DURATIONS)) { out[k] = c / 1000; c += ms; }
  return out;
})();
const GLOW = [['20%', '30%'], ['70%', '20%'], ['30%', '70%'], ['75%', '65%'], ['50%', '45%'], ['50%', '50%']];

export default function VideoTemplate({
  durations = SCENE_DURATIONS, loop = true, paused = false, muted = false, onSceneChange,
}: { durations?: Record<string, number>; loop?: boolean; paused?: boolean; muted?: boolean; onSceneChange?: (k: string) => void } = {}) {
  const { currentSceneKey } = useVideoPlayer({ durations, loop, paused });
  useEffect(() => { onSceneChange?.(currentSceneKey); }, [currentSceneKey, onSceneChange]);
  const baseSceneKey = currentSceneKey.replace(/_r[12]$/, '');
  const sceneIndex = Math.max(0, Object.keys(SCENE_DURATIONS).indexOf(baseSceneKey));
  const SceneComponent = SCENE_COMPONENTS[baseSceneKey];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastRef = useRef<string | null>(null);
  useEffect(() => {
    const a = audioRef.current; if (!a) return;
    a.volume = 0.45;
    if (paused) { a.pause(); return; }
    if (lastRef.current !== currentSceneKey) {
      lastRef.current = currentSceneKey;
      const t = SCENE_START_SEC[baseSceneKey] ?? 0;
      if (Math.abs(a.currentTime - t) > 0.18) a.currentTime = t;
    }
    a.play().catch(() => {});
  }, [currentSceneKey, baseSceneKey, muted, paused]);
  const [gx, gy] = GLOW[sceneIndex];
  return (
    <VideoPausedContext.Provider value={paused}>
      <VideoCanvas aspectRatio={VIDEO_ASPECT_RATIO} style={{ backgroundColor: '#020617' }}>
        <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(148,163,184,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.06) 1px,transparent 1px)', backgroundSize: '6vh 6vh' }} />
        <motion.div className="absolute w-[90vh] h-[90vh] rounded-full -translate-x-1/2 -translate-y-1/2"
          style={{ background: 'radial-gradient(circle, rgba(34,211,238,.16), rgba(74,222,128,.06) 45%, transparent 70%)' }}
          animate={{ left: gx, top: gy }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
        <div className="absolute top-[4vh] left-[5vh] flex items-center gap-[1.4vh] opacity-80" style={{ opacity: sceneIndex === 5 ? 0 : 0.85, transition: 'opacity .4s' }}>
          <img src={`${import.meta.env.BASE_URL}images/vibe2a-icon.png`} className="w-[4vh] h-[4vh] rounded-[1vh]" />
          <span className="text-[2.6vh] font-bold">Vibe2A</span>
        </div>
        <AnimatePresence mode="popLayout">{SceneComponent && <SceneComponent key={currentSceneKey} />}</AnimatePresence>
        <audio ref={audioRef} src="/public-objects/vibe2a/report-card-explainer-music-20261203.mp3" preload="auto" autoPlay muted={muted} />
      </VideoCanvas>
    </VideoPausedContext.Provider>
  );
}
