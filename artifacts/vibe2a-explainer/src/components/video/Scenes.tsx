import { motion, type TargetAndTransition } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';

const ICON = `${import.meta.env.BASE_URL}images/vibe2a-icon.png`;
const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const shell = 'absolute inset-0 flex flex-col items-center justify-center';
const ex = (o: object) => o as TargetAndTransition;
const exitPush = ex({ opacity: 0, scale: 1.08, filter: 'blur(6px)', transition: { duration: 0.45 } });

function Words({ text, delay = 0, className = '' }: { text: string; delay?: number; className?: string }) {
  return (
    <h1 className={className} style={{ fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.02 }}>
      {text.split(' ').map((w, i) => (
        <motion.span key={i} className="inline-block mr-[0.25em]"
          initial={{ y: '0.6em', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ delay: delay + i * 0.08, duration: 0.55, ease }}>{w}</motion.span>
      ))}
    </h1>
  );
}

export function HookScene() {
  const url = 'yoursite.example';
  const [n, setN] = useState(0);
  useSceneTimer(url.split('').map((_, i) => ({ time: 1300 + i * 60, callback: () => setN(i + 1) })));
  return (
    <motion.div className={shell} exit={exitPush}>
      <Words text="How healthy is your website?" delay={0.2} className="text-[8.5vh] text-center" />
      <motion.div className="relative mt-[6vh] w-[62vh] h-[9vh] rounded-[2vh] border flex items-center px-[3vh] overflow-hidden"
        style={{ borderColor: 'var(--line)', background: 'rgba(15,23,42,.8)' }}
        initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.6, ease }}>
        <span className="mono text-[3.4vh]" style={{ color: 'var(--muted)' }}>https://</span>
        <span className="mono text-[3.4vh]">{url.slice(0, n)}</span>
        <motion.span className="w-[0.3vh] h-[4vh] ml-1" style={{ background: 'var(--cyan)' }}
          animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.8, repeat: Infinity }} />
        <motion.div className="absolute inset-y-0 w-[12vh]" style={{ background: 'linear-gradient(90deg,transparent,rgba(34,211,238,.45),transparent)' }}
          initial={{ x: '-15vh' }} animate={{ x: '70vh' }} transition={{ delay: 3.0, duration: 0.9, ease: 'easeInOut' }} />
      </motion.div>
    </motion.div>
  );
}

const CHECKS = [
  ['SEO', 'titles, meta, headings'], ['Security', 'SSL & headers'], ['Performance', 'Core Web Vitals'], ['Keywords', 'on-page focus'],
  ['Accessibility', 'alt text, contrast'], ['Email security', 'SPF, DKIM, DMARC'], ['Mobile', 'viewport & tap targets'], ['AI readiness', 'opt-in check'],
];
export function ChecksScene() {
  return (
    <motion.div className={shell} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease }}
      exit={ex({ opacity: 0, scale: 0.6, x: '-20vw', transition: { duration: 0.5, ease } })}>
      <Words text="One scan. Eight areas checked." className="text-[6.5vh] mb-[5vh]" />
      <div className="grid grid-cols-4 gap-[2vh] w-[150vh]">
        {CHECKS.map(([t, d], i) => {
          const opt = i === 7;
          return (
            <motion.div key={t} className="relative rounded-[1.8vh] border p-[2.4vh] h-[17vh]"
              style={{ borderColor: opt ? 'rgba(74,222,128,.5)' : 'var(--line)', borderStyle: opt ? 'dashed' : 'solid', background: 'rgba(15,23,42,.75)' }}
              initial={{ opacity: 0, y: 40, rotateX: 40 }} animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ delay: 0.5 + i * 0.12, duration: 0.6, ease }}>
              <div className="text-[3.4vh] font-bold">{t}</div>
              <div className="mono text-[2.1vh] mt-[1vh]" style={{ color: 'var(--muted)' }}>{d}</div>
              {opt ? <span className="mono absolute top-[2vh] right-[2vh] text-[1.7vh] px-[1vh] rounded" style={{ background: 'rgba(74,222,128,.15)', color: 'var(--green)' }}>OPTIONAL</span>
                : <motion.div className="absolute bottom-[2vh] right-[2vh] w-[3.4vh] h-[3.4vh] rounded-full flex items-center justify-center text-[2vh] font-bold"
                  style={{ background: 'var(--cyan)', color: '#020617' }} initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ delay: 1.8 + i * 0.15, type: 'spring', stiffness: 400, damping: 18 }}>
                  <svg width="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><path d="M4 12l5 5L20 6" /></svg>
                </motion.div>}
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

const CATS: [string, number][] = [['SEO', 81], ['Security', 62], ['Performance', 77], ['Accessibility', 69], ['Email security', 48], ['Mobile', 88]];
const col = (s: number) => (s >= 80 ? 'var(--green)' : s >= 60 ? '#facc15' : '#f87171');
export function ReportScene() {
  const [score, setScore] = useState(0);
  useSceneTimer(Array.from({ length: 25 }, (_, i) => ({ time: 700 + i * 50, callback: () => setScore(Math.round(((i + 1) / 25) * 71)) })));
  const C = 2 * Math.PI * 45;
  return (
    <motion.div className="absolute inset-0 flex items-center justify-center gap-[7vh]"
      initial={{ opacity: 0, x: '20vw', scale: 0.8 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ duration: 0.6, ease }}
      exit={ex({ opacity: 0, x: '-30vw', transition: { duration: 0.5, ease } })}>
      <div className="relative rounded-[3vh] border p-[5vh] flex gap-[6vh] items-center" style={{ borderColor: 'var(--line)', background: 'rgba(15,23,42,.85)' }}>
        <motion.div className="mono absolute -top-[2.4vh] left-[5vh] text-[1.9vh] px-[1.6vh] py-[0.6vh] rounded-full"
          style={{ background: '#facc15', color: '#020617', fontWeight: 600 }}
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          ILLUSTRATIVE EXAMPLE — not a real customer result
        </motion.div>
        <div className="flex flex-col items-center">
          <div className="relative w-[34vh] h-[34vh]">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(148,163,184,.15)" strokeWidth="6" />
              <motion.circle cx="50" cy="50" r="45" fill="none" stroke="url(#g)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C}
                initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - 0.71) }} transition={{ delay: 0.7, duration: 1.3, ease }} />
              <defs><linearGradient id="g"><stop offset="0" stopColor="#4ade80" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-[11vh] font-extrabold leading-none">{score}</div>
              <div className="mono text-[2.2vh]" style={{ color: 'var(--muted)' }}>/ 100 overall</div>
            </div>
          </div>
          <div className="text-[3vh] mt-[2vh] font-semibold">Website report card</div>
        </div>
        <div className="w-[60vh] flex flex-col gap-[2.2vh]">
          {CATS.map(([n, s], i) => (
            <motion.div key={n} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1 + i * 0.15, duration: 0.45, ease }}>
              <div className="flex justify-between text-[2.7vh]"><span>{n}</span><span className="mono font-semibold" style={{ color: col(s) }}>{s}</span></div>
              <div className="h-[1.1vh] rounded-full mt-[0.6vh]" style={{ background: 'rgba(148,163,184,.15)' }}>
                <motion.div className="h-full rounded-full origin-left" style={{ width: `${s}%`, background: col(s) }}
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.2 + i * 0.15, duration: 0.8, ease }} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

const FINDINGS = [
  ['SEO', 'Homepage has no meta description', 'Add a 150-160 character summary of the page'],
  ['Email', 'No DMARC policy published', 'Add a DMARC TXT record, starting with p=none'],
  ['Accessibility', '12 images missing alt text', 'Describe each image in its alt attribute'],
];
export function FindingsScene() {
  return (
    <motion.div className={shell} initial={{ opacity: 0, x: '25vw' }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, ease }} exit={exitPush}>
      <Words text="Every score comes with the why, and the fix." className="text-[6vh] mb-[5vh]" />
      <div className="w-[140vh] flex flex-col gap-[2.4vh]">
        {FINDINGS.map(([cat, issue, fix], i) => (
          <motion.div key={cat} className="rounded-[2vh] border grid grid-cols-[20vh_1fr_1fr] items-center gap-[3vh] px-[3.5vh] py-[2.6vh]"
            style={{ borderColor: 'var(--line)', background: 'rgba(15,23,42,.85)' }}
            initial={{ opacity: 0, y: 40, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.6 + i * 0.5, duration: 0.5, ease }}>
            <span className="mono text-[2vh] uppercase" style={{ color: 'var(--cyan)' }}>{cat}</span>
            <span className="text-[2.9vh] flex items-center gap-[1.4vh]"><span className="w-[1.4vh] h-[1.4vh] rounded-full shrink-0" style={{ background: '#f87171' }} />{issue}</span>
            <motion.span className="text-[2.9vh] font-semibold" style={{ color: 'var(--green)' }}
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.1 + i * 0.5, duration: 0.45, ease }}>
              Fix: {fix}
            </motion.span>
          </motion.div>
        ))}
      </div>
      <motion.div className="mono text-[1.9vh] mt-[3vh]" style={{ color: 'var(--muted)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.5 }}>
        Example findings, for illustration
      </motion.div>
    </motion.div>
  );
}

const AI = [
  ['Structured data', 'JSON-LD, OpenGraph'],
  ['Crawlability', 'robots.txt, llms.txt'],
  ['Content access', 'SSR, semantic HTML'],
  ['Agent endpoints', '/.well-known/mcp'],
];
export function AiScene() {
  const [handoff, setHandoff] = useState(false);
  useSceneTimer([{ time: 2700, callback: () => setHandoff(true) }]);

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center px-[6vh]"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={handoff ? { opacity: 1, scale: 1.045, x: '1vw' } : { opacity: 1, scale: 1, x: 0 }}
      transition={{ duration: handoff ? 0.48 : 0.5, ease }}
      exit={ex({ opacity: 0, scale: 1.08, filter: 'blur(5px)', transition: { duration: 0.42, ease } })}
      style={{ transformOrigin: '72% 52%' }}
    >
      <Words text="AI readiness, plus MCP." className="text-[6.2vh] mb-[3vh]" />
      <div className="grid grid-cols-[57vh_91vh] gap-[3vh] items-stretch">
        <motion.section
          className="rounded-[2vh] border p-[2.2vh]"
          style={{ borderColor: 'var(--line)', background: 'rgba(15,23,42,.78)' }}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.45, ease }}
        >
          <div className="mono uppercase tracking-[0.12em] text-[1.8vh] mb-[1.5vh]" style={{ color: 'var(--green)' }}>
            Optional readiness signals
          </div>
          <div className="grid grid-cols-2 gap-[1.2vh]">
            {AI.map(([title, detail], i) => (
              <motion.div
                key={title}
                className="min-h-[12.5vh] rounded-[1.3vh] border px-[1.6vh] py-[1.4vh]"
                style={{ borderColor: 'rgba(74,222,128,.25)', background: 'rgba(74,222,128,.055)' }}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.1, duration: 0.36, ease }}
              >
                <div className="text-[2.45vh] font-bold leading-tight">{title}</div>
                <div className="mono text-[1.75vh] mt-[0.8vh] leading-snug" style={{ color: 'var(--muted)' }}>{detail}</div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        <motion.section
          className="relative overflow-hidden rounded-[2vh] border p-[2.5vh] flex flex-col justify-between"
          style={{ borderColor: 'rgba(34,211,238,.42)', background: 'linear-gradient(135deg, rgba(8,22,38,.96), rgba(15,23,42,.92))' }}
          initial={{ opacity: 0, x: 34, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ delay: 0.28, duration: 0.52, ease }}
        >
          <div className="absolute top-0 left-0 h-[0.35vh] w-full origin-left" style={{ background: 'var(--cyan)' }}>
            <motion.div className="h-full w-full origin-left" style={{ background: 'var(--green)' }}
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.55, duration: 0.85, ease }} />
          </div>
          <div className="flex items-center justify-between">
            <div className="mono uppercase tracking-[0.14em] text-[1.9vh]" style={{ color: 'var(--cyan)' }}>
              Claude Code · local MCP setup
            </div>
            <div className="mono uppercase text-[1.55vh] tracking-[0.08em] px-[1vh] py-[0.55vh] rounded-full border"
              style={{ borderColor: 'rgba(74,222,128,.38)', color: 'var(--green)', background: 'rgba(74,222,128,.08)' }}>
              Vibe2A
            </div>
          </div>
          <motion.div className="rounded-[1.2vh] border px-[1.8vh] py-[1.65vh] mt-[1.9vh]"
            style={{ borderColor: 'rgba(148,163,184,.18)', background: 'rgba(2,6,23,.72)' }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.4, ease }}>
            <div className="mono text-[1.65vh] mb-[0.8vh]" style={{ color: 'var(--muted)' }}>ONE-LINE INSTALL</div>
            <div className="flex items-center gap-[1.1vh] whitespace-nowrap">
              <span className="mono text-[2.5vh] font-bold" style={{ color: 'var(--green)' }}>$</span>
              <code className="mono text-[2.25vh] tracking-[-0.045em] font-semibold" style={{ color: 'var(--ink)' }}>
                claude mcp add vibe2a -- npx -y vibe2a mcp
              </code>
            </div>
          </motion.div>
          <div className="flex items-center gap-[1.6vh] mt-[1.5vh]">
            <div className="mono uppercase tracking-[0.1em] text-[1.65vh] whitespace-nowrap" style={{ color: 'var(--muted)' }}>Tools exposed</div>
            <motion.div className="h-px flex-1 origin-left" style={{ background: 'rgba(34,211,238,.46)' }}
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.05, duration: 0.45, ease }} />
            <div className="flex gap-[1vh]">
              {['grade_site', 'get_issue_fix'].map((tool, i) => (
                <motion.div key={tool} className="mono text-[2.1vh] font-semibold px-[1.45vh] py-[1.1vh] rounded-[1vh] border"
                  style={{ borderColor: 'rgba(34,211,238,.32)', color: 'var(--cyan)', background: 'rgba(34,211,238,.08)' }}
                  initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 1.15 + i * 0.14, duration: 0.38, ease }}>
                  {tool}
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>
      </div>
      <motion.div className="text-[2.2vh] mt-[2.2vh]" style={{ color: 'var(--muted)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.45, duration: 0.35 }}>
        Readiness signals only. No guarantee of AI visibility.
      </motion.div>
    </motion.div>
  );
}

export function OutroScene() {
  return (
    <motion.div className={shell} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={ex({ opacity: 0, transition: { duration: 0.3 } })}>
      <div className="flex items-center gap-[4vh]">
        <motion.img src={ICON} className="w-[18vh] h-[18vh] rounded-[4vh]" initial={{ scale: 0.3, rotate: -30, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }} />
        <motion.div className="text-[15vh] font-extrabold" style={{ letterSpacing: '-0.04em' }} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.5, ease }}>Vibe2A</motion.div>
      </div>
      <motion.div className="text-[4.4vh] font-semibold mt-[2vh]" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.5 }}>
        Free website report card
      </motion.div>
      <motion.div className="mono text-[3vh] mt-[1.5vh]" style={{ color: 'var(--cyan)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>vibe2a.com</motion.div>
      <motion.div className="text-[1.9vh] mt-[4vh]" style={{ color: 'var(--muted)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>A TriFused product</motion.div>
    </motion.div>
  );
}
