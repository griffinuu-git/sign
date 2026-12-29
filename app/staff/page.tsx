"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { AstraLogo } from "@/components/AstraLogo";
import { SignatureModal } from "@/components/SignatureModal";
import { StaffNameRow } from "@/components/StaffNameRow";
import { WavyBlock } from "@/components/ui/wavy-text-block";
import { staff, type StaffMember, type StaffType } from "@/data/staff";
import { clearSignatures, getSignedIds } from "@/lib/signatures";

const TABS: { label: string; type: StaffType }[] = [
  { label: "Teaching", type: "Teaching" },
  { label: "Non-Teaching", type: "Non-teaching" },
];

export default function StaffPage() {
  const [activeType, setActiveType] = React.useState<StaffType>("Teaching");
  const [signedIds, setSignedIds] = React.useState<Set<string>>(new Set());
  const [dialog, setDialog] = React.useState<{
    member: StaffMember;
    origin: { x: number; y: number };
  } | null>(null);
  const [resetConfirm, setResetConfirm] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const frameRef = React.useRef(0);
  const toastTimerRef = React.useRef<number | null>(null);

  const members = React.useMemo(
    () => staff.filter((member) => member.type === activeType),
    [activeType],
  );

  React.useEffect(() => {
    let active = true;
    getSignedIds()
      .then((ids) => {
        if (active) setSignedIds(new Set(ids));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateFocus = React.useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const box = scroller.getBoundingClientRect();
    const centre = box.top + box.height / 2;
    const rows = Array.from(
      scroller.querySelectorAll<HTMLElement>(".staff-row"),
    );

    let closest: HTMLElement | null = null;
    let closestDistance = Infinity;
    for (const row of rows) {
      const rect = row.getBoundingClientRect();
      const distance = Math.min(
        1,
        Math.abs(rect.top + rect.height / 2 - centre) / (box.height * 0.42),
      );
      row.style.setProperty("--dist", distance.toFixed(3));
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = row;
      }
    }
    for (const row of rows) {
      if (row === closest) row.setAttribute("data-active", "true");
      else row.removeAttribute("data-active");
    }
  }, []);

  React.useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    const measureSpacer = () => {
      const row = scroller.querySelector<HTMLElement>(".staff-row");
      const rowHeight = row ? row.getBoundingClientRect().height : 92;
      const spacer = Math.max(
        84,
        Math.round((scroller.clientHeight - rowHeight) / 2),
      );
      scroller.style.setProperty("--staff-spacer", `${spacer}px`);
    };

    const schedule = () => {
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = 0;
        updateFocus();
      });
    };

    const onResize = () => {
      measureSpacer();
      schedule();
    };

    measureSpacer();
    scroller.scrollTop = 0;
    schedule();
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(schedule).catch(() => {});

    return () => {
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
  }, [activeType, updateFocus]);

  React.useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  };

  const handleSaved = (member: StaffMember) => {
    // Tick the name immediately; the modal shows the replay + thank-you
    // for 2 seconds before closing itself.
    setSignedIds((prev) => new Set(prev).add(member.id));
    showToast(`Thank you, ${member.name}`);
  };

  const handleReset = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      await clearSignatures();
      setSignedIds(new Set());
      setDialog(null);
      setResetConfirm(false);
      showToast("All signatures cleared");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="staff-shell">
      <AstraLogo />

      <div className="staff-tabs" role="tablist" aria-label="Staff categories">
        {TABS.map((tab) => (
          <button
            key={tab.type}
            type="button"
            role="tab"
            aria-selected={activeType === tab.type}
            className="staff-tab"
            data-active={activeType === tab.type ? "true" : undefined}
            onClick={() => setActiveType(tab.type)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="staff-reset"
        onClick={() => setResetConfirm(true)}
      >
        <RotateCcw size={24} strokeWidth={2.5} aria-hidden="true" />
        Reset All
      </button>

      <div className="staff-list-wrap" data-blurred={dialog ? "true" : undefined}>
        <WavyBlock
          containerRef={scrollRef}
          className="staff-scroll"
          aria-label={`${activeType} staff names`}
        >
          {members.map((member, index) => (
            <StaffNameRow
              key={member.id}
              member={member}
              index={index}
              signed={signedIds.has(member.id)}
              onOpen={(selected, origin) => setDialog({ member: selected, origin })}
            />
          ))}
        </WavyBlock>
      </div>

      <AnimatePresence>
        {dialog ? (
          <SignatureModal
            key={dialog.member.id}
            member={dialog.member}
            signed={signedIds.has(dialog.member.id)}
            origin={dialog.origin}
            onClose={() => setDialog(null)}
            onSaved={handleSaved}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {resetConfirm ? (
          <motion.div
            className="staff-reset-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-label="Reset all signatures"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResetConfirm(false)}
          >
            <motion.div
              className="staff-reset-card"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", damping: 24, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
            >
              <p className="stage-confirm-title">Remove all signatures?</p>
              <p className="stage-confirm-body">
                This clears every saved signature so the kiosk starts fresh.
              </p>
              <div className="stage-actions">
                <button
                  type="button"
                  className="stage-btn stage-btn-secondary"
                  onClick={() => setResetConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="stage-btn stage-btn-primary"
                  disabled={resetting}
                  onClick={handleReset}
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast}
            className="stage-toast"
            role="status"
            initial={{ opacity: 0, scale: 0.85, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", damping: 22, stiffness: 300 }}
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
