"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { AstraLogo } from "@/components/AstraLogo";

interface KioskFrameProps {
  slot: "landing" | "staff" | "sign";
  children?: ReactNode;
}

export function KioskFrame({ slot, children }: KioskFrameProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="kiosk-root">
      <header className="kiosk-header">
        <AstraLogo />
      </header>

      <main className="kiosk-stage">
        <motion.section
          className="kiosk-slot"
          data-kiosk-slot={slot}
          aria-label={`${slot} screen`}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.section>
      </main>
    </div>
  );
}
