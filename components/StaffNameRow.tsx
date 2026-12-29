"use client";

import * as React from "react";
import { Check } from "lucide-react";
import {
  WavyBlockItem,
  type WavyTextsConfig,
} from "@/components/ui/wavy-text-block";
import type { StaffMember } from "@/data/staff";

export const STAFF_WAVY_CONFIG: Partial<WavyTextsConfig> = {
  baseOffsetFactor: 0,
  baseAmplitude: 220,
  frequency: 35,
  progressScale: 24,
  spring: { damping: 24, stiffness: 260 },
};

interface StaffNameRowProps {
  member: StaffMember;
  index: number;
  signed: boolean;
  onOpen: (member: StaffMember, origin: { x: number; y: number }) => void;
}

export function StaffNameRow({
  member,
  index,
  signed,
  onOpen,
}: StaffNameRowProps) {
  const nameRef = React.useRef<HTMLSpanElement>(null);
  const fitRef = React.useRef(1);
  const downRef = React.useRef<{ x: number; y: number; id: number } | null>(
    null,
  );

  // Long names shrink to fit the available lane, including the 1.15 centre scale.
  React.useLayoutEffect(() => {
    const span = nameRef.current;
    const row = span?.closest<HTMLElement>(".staff-row");
    if (!span || !row) return;

    const fit = () => {
      const naturalWidth = span.scrollWidth / fitRef.current;
      const maxWidth = Math.max(1, row.clientWidth);
      const next = Math.min(1, maxWidth / (naturalWidth * 1.15));
      fitRef.current = next;
      span.style.setProperty("--fit", String(next));
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => observer.disconnect();
  }, [member.name]);

  const openFrom = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    onOpen(member, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <WavyBlockItem
      index={index}
      config={STAFF_WAVY_CONFIG}
      className="staff-row"
      data-name-row=""
      role="button"
      tabIndex={0}
      aria-label={`${member.name}${signed ? ", signature saved" : ", tap to sign"}`}
      onPointerDown={(e) => {
        downRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }}
      onPointerUp={(e) => {
        const down = downRef.current;
        downRef.current = null;
        if (!down || down.id !== e.pointerId) return;
        // Dragging to scroll must never open the signature box.
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
        openFrom(e.currentTarget);
      }}
      onPointerCancel={() => {
        downRef.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFrom(e.currentTarget);
        }
      }}
    >
      <div className="staff-row-inner" data-staff-id={member.id}>
        <span ref={nameRef} className="staff-name">
          {member.name}
        </span>
        {signed ? (
          <Check className="staff-tick" strokeWidth={3} aria-hidden="true" />
        ) : null}
      </div>
    </WavyBlockItem>
  );
}
