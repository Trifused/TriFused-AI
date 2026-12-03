export interface SceneDetails { title: string; filePath: string }
const f = 'src/components/video/Scenes.tsx';
export const SCENE_DETAILS: Record<string, SceneDetails> = {
  hook: { title: 'Hook', filePath: f }, checks: { title: 'Eight checks', filePath: f }, report: { title: 'Example report card', filePath: f },
  findings: { title: 'Findings and fixes', filePath: f }, ai: { title: 'AI readiness (opt-in)', filePath: f }, outro: { title: 'Lockup', filePath: f },
};
