import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Pause, Sparkles, X } from 'lucide-react';
import { NEWS_STORIES, type NewsStory, type NewsStoryAction } from '@/data/newsStories';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';
import { HorizontalRibbon } from './HorizontalRibbon';

const STORY_DURATION_MS = 5500;
const SEEN_STORIES_KEY = 'woopy_papi_seen_stories_v1';

function readSeenStories(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SEEN_STORIES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((s): s is string => typeof s === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

interface NewsStoriesBarProps {
  onAction: (action: NewsStoryAction) => void;
}

export function NewsStoriesBar({ onAction }: NewsStoriesBarProps) {
  const { t, pickText } = useLocale();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [seenIds, setSeenIds] = useState<Set<string>>(readSeenStories);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const pointerDownAtRef = useRef<number>(0);

  // Persist seen stories across reloads
  useEffect(() => {
    try {
      window.localStorage.setItem(SEEN_STORIES_KEY, JSON.stringify(Array.from(seenIds)));
    } catch {
      // ignore storage quota errors
    }
  }, [seenIds]);

  // Body scroll lock + Escape close when story viewer is open
  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((curr) =>
          curr === null ? null : curr < NEWS_STORIES.length - 1 ? curr + 1 : null,
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((curr) => (curr === null ? null : Math.max(0, curr - 1)));
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex !== null]);

  // Mark story seen and reset progress when index changes
  useEffect(() => {
    if (activeIndex === null) {
      setPaused(false);
      progressRef.current = 0;
      setProgress(0);
      return;
    }
    progressRef.current = 0;
    setProgress(0);
    const story = NEWS_STORIES[activeIndex];
    if (story) {
      setSeenIds((prev) => {
        if (prev.has(story.id)) return prev;
        const next = new Set(prev);
        next.add(story.id);
        return next;
      });
    }
  }, [activeIndex]);

  // Smooth pauseable progress timer
  useEffect(() => {
    if (activeIndex === null || paused) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(now - lastTs, 120);
      lastTs = now;
      const next = progressRef.current + (dt / STORY_DURATION_MS) * 100;
      if (next >= 100) {
        progressRef.current = 100;
        setProgress(100);
        if (activeIndex < NEWS_STORIES.length - 1) {
          setActiveIndex(activeIndex + 1);
        } else {
          setActiveIndex(null);
        }
        return;
      }
      progressRef.current = next;
      setProgress(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeIndex, paused]);

  const openStory = (idx: number) => {
    hapticTap('light');
    setActiveIndex(idx);
    const story = NEWS_STORIES[idx];
    if (story) {
      setSeenIds((prev) => new Set(prev).add(story.id));
    }
  };

  const handleZonePointerDown = () => {
    pointerDownAtRef.current = Date.now();
    setPaused(true);
  };

  const handleZonePointerUp = (dir: 'prev' | 'next') => {
    const heldMs = Date.now() - pointerDownAtRef.current;
    setPaused(false);
    if (heldMs < 240 && activeIndex !== null) {
      if (dir === 'prev') {
        setActiveIndex(Math.max(0, activeIndex - 1));
      } else if (activeIndex < NEWS_STORIES.length - 1) {
        setActiveIndex(activeIndex + 1);
      } else {
        setActiveIndex(null);
      }
    }
  };

  const activeStory: NewsStory | null = activeIndex !== null ? NEWS_STORIES[activeIndex] ?? null : null;

  return (
    <>
      <section className="pt-3 pb-1 md:pt-4 md:pb-2">
        <div className="flex items-center justify-between px-4 md:px-6 lg:px-8 mb-2">
          <div className="flex items-center gap-1.5 text-[12px] md:text-[13px] font-semibold text-[var(--ink-secondary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            <span>{t.newsStripTitle}</span>
          </div>
          <span className="text-[11px] md:text-[12px] text-[var(--ink-muted)]">{t.swipeHintLabel}</span>
        </div>

        <HorizontalRibbon
          className="gap-3 md:gap-4 px-4 md:px-6 lg:px-8 pb-1 snap-x snap-mandatory"
          scrollStepPx={240}
          ariaLabel={t.newsStripTitle}
        >
          {NEWS_STORIES.map((story, idx) => {
            const seen = seenIds.has(story.id);
            const label = pickText(story.shortLabelRu, story.shortLabelUz);
            return (
              <motion.button
                key={story.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => openStory(idx)}
                className="snap-start flex w-[74px] md:w-[88px] shrink-0 flex-col items-center gap-1.5 text-center"
              >
                <div
                  className={`relative rounded-full p-[2.5px] transition-all ${
                    seen
                      ? 'bg-[var(--border-hairline)]'
                      : 'bg-[linear-gradient(135deg,#D9B566_0%,#B58E43_55%,#2D6A5B_100%)]'
                  }`}
                >
                  <div className="h-[62px] w-[62px] md:h-[74px] md:w-[74px] overflow-hidden rounded-full border-2 border-[var(--bg-canvas)] bg-[#F6F2EA]">
                    <img
                      src={resolveAssetUrl(story.image)}
                      alt={label}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  </div>
                </div>
                <span className="w-full truncate text-[11px] md:text-[12px] font-medium text-[var(--ink-primary)]">
                  {label}
                </span>
              </motion.button>
            );
          })}
        </HorizontalRibbon>
      </section>

      {/* Fullscreen Mobile Story Viewer */}
      <AnimatePresence>
        {activeStory && activeIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={pickText(activeStory.titleRu, activeStory.titleUz)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3"
            onClick={() => setActiveIndex(null)}
          >
            <motion.div
              key={activeStory.id}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="relative flex h-[min(740px,88dvh)] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl bg-[#1E1A16] text-white shadow-2xl select-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Progress bars (pauseable on hold) */}
              <div className="absolute top-3 left-3 right-3 z-20 flex gap-1.5">
                {NEWS_STORIES.map((s, i) => (
                  <div
                    key={s.id}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    {i < activeIndex ? (
                      <div className="h-full w-full bg-white" />
                    ) : i === activeIndex ? (
                      <div
                        className="h-full bg-[#E6C57A]"
                        style={{ width: `${Math.min(100, progress)}%` }}
                      />
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Header */}
              <div className="absolute top-7 left-4 right-4 z-20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white/16 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-[#F4D996]">
                    {pickText(activeStory.tagRu, activeStory.tagUz)}
                  </span>
                  <span className="text-[11px] text-white/70">
                    {pickText(activeStory.dateLabelRu, activeStory.dateLabelUz)}
                  </span>
                  {paused && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                      <Pause className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close news"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Tap / Hold-to-Pause zones (prev / next) */}
              <div className="absolute inset-x-0 top-16 bottom-36 z-10 grid grid-cols-2">
                <button
                  type="button"
                  aria-label="Previous story"
                  onPointerDown={handleZonePointerDown}
                  onPointerUp={() => handleZonePointerUp('prev')}
                  onPointerLeave={() => setPaused(false)}
                  onPointerCancel={() => setPaused(false)}
                  className="h-full w-full cursor-pointer bg-transparent"
                />
                <button
                  type="button"
                  aria-label="Next story"
                  onPointerDown={handleZonePointerDown}
                  onPointerUp={() => handleZonePointerUp('next')}
                  onPointerLeave={() => setPaused(false)}
                  onPointerCancel={() => setPaused(false)}
                  className="h-full w-full cursor-pointer bg-transparent"
                />
              </div>

              {/* Visual Backdrop */}
              <div className="relative flex-1 bg-[#F6F2EA] overflow-hidden">
                <img
                  src={resolveAssetUrl(activeStory.image)}
                  alt={pickText(activeStory.titleRu, activeStory.titleUz)}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#181410] via-[#181410]/45 to-black/30" />
              </div>

              {/* Story Copy + Action CTA */}
              <div className="relative z-20 -mt-36 px-5 pb-5 pt-4 space-y-2.5">
                <p className="text-[10.5px] font-medium text-white/55">
                  {t.storyHoldPauseHint}
                </p>
                <h3 className="font-display text-[28px] leading-[1.08] font-semibold text-white">
                  {pickText(activeStory.titleRu, activeStory.titleUz)}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-white/85">
                  {pickText(activeStory.bodyRu, activeStory.bodyUz)}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    const act = activeStory.action;
                    setActiveIndex(null);
                    onAction(act);
                  }}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#FAF8F4] py-3.5 text-[14px] font-semibold text-[#1C1917]"
                >
                  {pickText(activeStory.ctaRu, activeStory.ctaUz)}
                  <ArrowUpRight className="h-4 w-4 text-[var(--accent-gold)]" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
