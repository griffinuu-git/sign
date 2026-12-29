"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";

const MotionLink = motion.create(Link);

export function AstraLogo() {
  const reduceMotion = useReducedMotion();

  return (
    <MotionLink
      href="/"
      aria-label="ASTRA 2K26 — return to home"
      className="kiosk-logo-link"
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
    >
      <Image
        src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/astra-logo.png`}
        alt="ASTRA 2K26, AI Department, Aditya Degree College, Gajuwaka"
        width={1575}
        height={487}
        priority
        unoptimized
        className="kiosk-logo-image"
      />
    </MotionLink>
  );
}
