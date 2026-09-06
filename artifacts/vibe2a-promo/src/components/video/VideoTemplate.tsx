import { AnimatePresence } from 'framer-motion';

import {
  VideoCanvas,
  type VideoAspectRatio,
  useVideoPlayer,
} from '@/lib/video';

import {
  CampaignHookScene,
  CallToActionScene,
  ScheduledReportsScene,
  SiteScanScene,
} from './Vibe2AScenes';

const SCENE_DURATIONS = {
  hook: 3200,
  scan: 3400,
  reports: 3400,
  cta: 5000,
};

const VIDEO_ASPECT_RATIO: VideoAspectRatio = '16:9';

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({
    durations: SCENE_DURATIONS,
    loop: false,
  });

  const scenes = [
    <CampaignHookScene key="hook" />,
    <SiteScanScene key="scan" />,
    <ScheduledReportsScene key="reports" />,
    <CallToActionScene key="cta" />,
  ];

  return (
    <VideoCanvas
      aspectRatio={VIDEO_ASPECT_RATIO}
      className="vibe-video"
      style={{ backgroundColor: 'var(--vibe-bg)' }}
    >
      <AnimatePresence mode="sync">{scenes[currentScene]}</AnimatePresence>
    </VideoCanvas>
  );
}