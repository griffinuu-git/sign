'use client';

import {
  HTMLMotionProps,
  motion,
  MotionValue,
  SpringOptions,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import React from 'react';

export interface WavyTextsConfig {
  baseOffsetFactor: number;
  baseExtra: number;
  baseAmplitude: number;
  lengthEffect: number;
  frequency: number;
  progressScale: number;
  phaseShiftDeg: number;
  spring: SpringOptions;
}

interface WavyBlockItemProps extends HTMLMotionProps<'div'> {
  index: number;
  config?: Partial<WavyTextsConfig>;
}

interface WavyBlockContextValue {
  scrollYProgress: MotionValue<number>;
  maxLen: number;
  windowWidth: number;
}

/** Kiosk-tuned defaults: zero base offset, 220px amplitude, 24 rad progress. */
export const DEFAULT_WAVY_CONFIG: WavyTextsConfig = {
  baseOffsetFactor: 0,
  baseExtra: 0,
  baseAmplitude: 220,
  lengthEffect: 0.6,
  frequency: 35,
  progressScale: 24,
  phaseShiftDeg: -180,
  spring: { damping: 24, stiffness: 260 },
};

const WavyBlockContext = React.createContext<WavyBlockContextValue | undefined>(
  undefined,
);

function useWavyBlockContext() {
  const context = React.useContext(WavyBlockContext);
  if (context === undefined) {
    throw new Error('useWavyBlockContext must be used within a WavyBlock');
  }
  return context;
}

const toRadian = (deg: number) => (deg * Math.PI) / 180;

export function WavyBlockItem({
  index,
  config: configOverride,
  style,
  ...props
}: WavyBlockItemProps) {
  const { scrollYProgress, maxLen, windowWidth } = useWavyBlockContext();
  const reducedMotion = useReducedMotion();
  const lengthFactor = Math.min(1, Math.max(0, maxLen / (maxLen || 1)));

  const config = React.useMemo<WavyTextsConfig>(
    () => ({
      ...DEFAULT_WAVY_CONFIG,
      ...configOverride,
      spring: { ...DEFAULT_WAVY_CONFIG.spring, ...configOverride?.spring },
    }),
    [configOverride],
  );

  const calculateX = React.useCallback(
    (p: number, width?: number) => {
      const phase = config.progressScale * p;
      const w = width ?? windowWidth;
      const baseOffset = config.baseOffsetFactor * w + config.baseExtra;
      const amplitudeScale = 1 - config.lengthEffect * lengthFactor;
      const amplitude = config.baseAmplitude * amplitudeScale;
      const angle =
        toRadian(config.frequency * index) +
        phase +
        toRadian(config.phaseShiftDeg);

      return baseOffset + amplitude * Math.cos(angle);
    },
    [config, lengthFactor, index, windowWidth],
  );

  const rawX = useMotionValue(calculateX(scrollYProgress.get()));
  const springX = useSpring(rawX, config.spring);
  const x = reducedMotion ? rawX : springX;

  // Initial positions are set on mount, before any scrolling occurs.
  React.useLayoutEffect(() => {
    const initialX = calculateX(scrollYProgress.get());
    rawX.set(initialX);
    springX.jump(initialX);
  }, [calculateX, rawX, scrollYProgress, springX]);

  React.useEffect(() => {
    const unsub = scrollYProgress.on('change', (p) => {
      rawX.set(calculateX(p));
    });
    return () => {
      if (unsub) unsub();
    };
  }, [scrollYProgress, rawX, calculateX]);

  return (
    <motion.div style={{ x, ...style }} suppressHydrationWarning {...props} />
  );
}

export function WavyBlock({
  maxLen: maxLenOverride,
  containerRef: externalRef,
  ...props
}: React.ComponentPropsWithRef<'div'> & {
  maxLen?: number;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const localRef = React.useRef<HTMLDivElement>(null);
  const containerRef = externalRef ?? localRef;

  const [maxLen, setMaxLen] = React.useState(maxLenOverride ?? 1);
  const [windowWidth, setWindowWidth] = React.useState(1472);

  React.useLayoutEffect(() => {
    const updateWidth = () => setWindowWidth(window.innerWidth);
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  React.useLayoutEffect(() => {
    if (maxLenOverride !== undefined) return;
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const longest = Array.from(el.children).reduce(
        (max, child) => Math.max(max, (child.textContent ?? '').trim().length),
        1,
      );
      setMaxLen(longest);
    };
    measure();
    const observer = new MutationObserver(measure);
    observer.observe(el, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [containerRef, maxLenOverride]);

  // The scrollable block itself is the container: progress spans the whole list.
  const { scrollYProgress } = useScroll({
    container: containerRef,
    trackContentSize: true,
  });

  return (
    <WavyBlockContext.Provider
      value={{ scrollYProgress, maxLen: maxLenOverride ?? maxLen, windowWidth }}
    >
      <div ref={containerRef} {...props} />
    </WavyBlockContext.Provider>
  );
}
