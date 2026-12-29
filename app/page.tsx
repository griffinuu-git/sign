"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AstraLogo } from "@/components/AstraLogo";
import SignaturePenFooter from "@/components/ui/signature-pen-footer";

const IDLE_MS = 60_000;
const IDLE_EVENTS = ["pointerdown", "pointermove", "touchstart", "keydown"] as const;

export default function LandingPage() {
  const router = useRouter();
  // Remounting the footer restarts the pen from the top-right corner.
  const [replayKey, setReplayKey] = React.useState(0);
  const replay = React.useCallback(() => setReplayKey((k) => k + 1), []);

  React.useEffect(() => {
    let timer = window.setTimeout(replay, IDLE_MS);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(replay, IDLE_MS);
    };

    IDLE_EVENTS.forEach((event) =>
      window.addEventListener(event, reset, { passive: true }),
    );
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) replay();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") replay();
    };
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(timer);
      IDLE_EVENTS.forEach((event) => window.removeEventListener(event, reset));
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [replay, replayKey]);

  return (
    <div className="kiosk-root">
      <AstraLogo />
      <SignaturePenFooter
        key={replayKey}
        word="Invited"
        title="You are all invited to ASTRA 2K26"
        description="Teaching and non-teaching staff of Aditya Degree College, Gajuwaka. Please select your name and leave your signature."
        actions={[
          {
            label: "Select Your Name →",
            href: "#",
            variant: "primary",
            onClick: () => router.push("/staff"),
          },
        ]}
        brand=""
        links={[]}
        legal=""
        stamp=""
        theme="light"
        trigger="view"
        duration={3}
        interactive={false}
        inkFrom="#FF8A2A"
        inkTo="#FF5A00"
        accent="#FF6600"
        background="#F5F5F5"
        foreground="#111111"
        height="100dvh"
        fontSans='"Space Grotesk", sans-serif'
      />
    </div>
  );
}
