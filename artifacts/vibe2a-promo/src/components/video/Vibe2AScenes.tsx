import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Gauge,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { SafeFrame } from '@/lib/video';

const enter = {
  initial: { opacity: 0, scale: 0.985, filter: 'blur(14px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, scale: 1.025, filter: 'blur(12px)' },
  transition: {
    duration: 0.42,
    ease: [0.16, 1, 0.3, 1] as const,
  },
};

const rise = {
  hidden: { opacity: 0, y: 42 },
  show: { opacity: 1, y: 0 },
};

function Scene({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.section {...enter} className={`scene ${className}`}>
      <BackgroundGrid />
      <SafeFrame>{children}</SafeFrame>
    </motion.section>
  );
}

function BackgroundGrid() {
  return (
    <>
      <motion.div
        className="ambient ambient-green"
        animate={{ x: ['-3%', '5%', '-3%'], y: ['-2%', '4%', '-2%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="ambient ambient-blue"
        animate={{ x: ['4%', '-4%', '4%'], y: ['3%', '-3%', '3%'] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="grid-lines" />
    </>
  );
}

function BrandLockup({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`brand-lockup ${dark ? 'brand-lockup-dark' : ''}`}>
      VIBE<span>2A</span>
    </div>
  );
}

export function CampaignHookScene() {
  return (
    <Scene className="hook-scene">
      <div className="topline">
        <BrandLockup />
        <motion.div
          className="campaign-pill"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
        >
          1-year campaign
        </motion.div>
      </div>

      <motion.div
        className="hook-copy"
        initial="hidden"
        animate="show"
        transition={{ staggerChildren: 0.2, delayChildren: 0.12 }}
      >
        <motion.div variants={rise} transition={{ duration: 0.55 }}>
          Site scan.
        </motion.div>
        <motion.div variants={rise} transition={{ duration: 0.55 }}>
          Scheduled reporting.
        </motion.div>
        <motion.div
          className="accent-copy"
          variants={rise}
          transition={{ duration: 0.55 }}
        >
          One year.
        </motion.div>
      </motion.div>

      <motion.div
        className="hook-rule"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 1.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />
    </Scene>
  );
}

const dimensions = ['SEO', 'Security', 'Performance', 'AI readiness'];

export function SiteScanScene() {
  return (
    <Scene className="benefit-scene">
      <div className="topline">
        <BrandLockup />
        <span className="scene-count">01 / 02</span>
      </div>

      <div className="benefit-layout">
        <motion.div
          className="benefit-copy"
          initial="hidden"
          animate="show"
          transition={{ staggerChildren: 0.16, delayChildren: 0.1 }}
        >
          <motion.div className="eyebrow" variants={rise}>
            <Search size="1em" strokeWidth={2.6} />
            On demand
          </motion.div>
          <motion.h2 variants={rise}>Scan the whole site.</motion.h2>
          <motion.p variants={rise}>
            Eight dimensions. One clear grade. A fix list for what comes next.
          </motion.p>
          <motion.div className="dimension-row" variants={rise}>
            {dimensions.map((dimension, index) => (
              <motion.span
                key={dimension}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + index * 0.1 }}
              >
                {dimension}
              </motion.span>
            ))}
          </motion.div>
        </motion.div>

        <motion.div
          className="scan-card"
          initial={{ opacity: 0, x: 80, rotate: 2 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          transition={{ delay: 0.15, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mock-browser">
            <i />
            <i />
            <i />
            <span>vibe2a.com/report</span>
          </div>
          <div className="score-area">
            <div className="score-ring">
              <motion.svg viewBox="0 0 120 120">
                <circle className="score-track" cx="60" cy="60" r="49" />
                <motion.circle
                  className="score-progress"
                  cx="60"
                  cy="60"
                  r="49"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 0.91 }}
                  transition={{ delay: 0.5, duration: 1.25, ease: 'easeOut' }}
                />
              </motion.svg>
              <motion.strong
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.75, type: 'spring', stiffness: 350 }}
              >
                A
              </motion.strong>
            </div>
            <div className="score-copy">
              <span>Website grade</span>
              <strong>Ready to improve</strong>
              <small>
                <Check size="1em" /> 8 dimensions checked
              </small>
            </div>
          </div>
          <div className="mini-metrics">
            <span>
              <Gauge size="1em" /> Performance
            </span>
            <span>
              <ShieldCheck size="1em" /> Security
            </span>
            <span>
              <Sparkles size="1em" /> AI visibility
            </span>
          </div>
        </motion.div>
      </div>
    </Scene>
  );
}

export function ScheduledReportsScene() {
  return (
    <Scene className="benefit-scene">
      <div className="topline">
        <BrandLockup />
        <span className="scene-count">02 / 02</span>
      </div>

      <div className="benefit-layout report-layout">
        <motion.div
          className="report-visual"
          initial={{ opacity: 0, x: -70 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="calendar-card"
            initial={{ rotate: -4 }}
            animate={{ rotate: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="calendar-top">
              <CalendarDays size="1.2em" />
              Monthly scan
              <span>Scheduled</span>
            </div>
            <div className="date-grid">
              {Array.from({ length: 21 }).map((_, index) => (
                <i
                  key={index}
                  className={index === 16 ? 'active-date' : ''}
                />
              ))}
            </div>
          </motion.div>

          <motion.div
            className="mail-card"
            initial={{ opacity: 0, y: 45, rotate: 3 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: 0.65, duration: 0.65 }}
          >
            <div className="mail-icon">
              <Mail />
            </div>
            <div>
              <span>Your Vibe2A report is ready</span>
              <strong>Grade improved · 3 fixes left</strong>
            </div>
            <Check className="mail-check" />
          </motion.div>
        </motion.div>

        <motion.div
          className="benefit-copy"
          initial="hidden"
          animate="show"
          transition={{ staggerChildren: 0.16, delayChildren: 0.18 }}
        >
          <motion.div className="eyebrow" variants={rise}>
            <Mail size="1em" strokeWidth={2.6} />
            Delivered monthly
          </motion.div>
          <motion.h2 variants={rise}>See what changed.</motion.h2>
          <motion.p variants={rise}>
            Get the same report on schedule—so improvements and regressions
            never hide.
          </motion.p>
          <motion.ul className="report-points" variants={rise}>
            <li>
              <Check /> Current grade vs. last period
            </li>
            <li>
              <Check /> New issues, ranked by impact
            </li>
          </motion.ul>
        </motion.div>
      </div>
    </Scene>
  );
}

export function CallToActionScene() {
  return (
    <Scene className="cta-scene">
      <motion.div
        className="cta-panel"
        initial={{ clipPath: 'inset(50% 50% 50% 50% round 3vmin)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0% round 0vmin)' }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      />

      <div className="cta-content">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
        >
          <BrandLockup dark />
        </motion.div>

        <motion.div
          className="cta-copy"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.65 }}
        >
          Know what&apos;s holding
          <br />
          your site back.
        </motion.div>

        <motion.a
          className="cta-button"
          href="https://vibe2a.com/api/checkout/vibe2a-year"
          aria-label="Get Vibe2A for one year for $12.67"
          initial={{ opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            delay: 1.15,
            type: 'spring',
            stiffness: 380,
            damping: 22,
          }}
        >
          Get 1 year — $12.67
          <ArrowUpRight size="1em" strokeWidth={2.8} />
        </motion.a>

        <motion.div
          className="cta-domain"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.55, duration: 0.55 }}
        >
          vibe2a.com
        </motion.div>

        <motion.div
          className="attribution"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.68 }}
          transition={{ delay: 2, duration: 0.6 }}
        >
          A TriFused tool
        </motion.div>
      </div>
    </Scene>
  );
}