"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { Signature } from "@/components/ui/signature";
import { eventLine } from "@/data/event";
import type { StaffMember } from "@/data/staff";
import {
  getSignatureRecord,
  saveSignatureRecord,
  type SignaturePoint,
  type SignatureRecord,
} from "@/lib/signatures";

const INK_WIDTH = 6;
const REPLAY_SECONDS = 2;

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Quadratic midpoint smoothing: one SVG path per drawn stroke. */
function strokeToPath(points: SignaturePoint[]): string {
  if (!points.length) return "";
  let d = `M${r1(points[0].x)} ${r1(points[0].y)}`;
  if (points.length === 1) return `${d} l0.1 0`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q${r1(points[i].x)} ${r1(points[i].y)} ${r1(midX)} ${r1(midY)}`;
  }
  const last = points[points.length - 1];
  return `${d} L${r1(last.x)} ${r1(last.y)}`;
}

function strokeLength(points: SignaturePoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    );
  }
  return len;
}

/** Duration and delay per stroke, proportional to length, ~2 seconds total. */
function replayTimings(record: SignatureRecord) {
  const weights = record.strokes.map((s) => Math.max(4, strokeLength(s)));
  const total = weights.reduce((sum, w) => sum + w, 0) || 1;
  let elapsed = 0;
  return record.paths.map((path, i) => {
    const duration = (REPLAY_SECONDS * weights[i]) / total;
    const delay = (REPLAY_SECONDS * elapsed) / total;
    elapsed += weights[i];
    return { path, duration, delay };
  });
}

interface SignatureModalProps {
  member: StaffMember;
  signed: boolean;
  origin: { x: number; y: number };
  onClose: () => void;
  onSaved: (member: StaffMember) => void;
}

export function SignatureModal({
  member,
  signed,
  origin,
  onClose,
  onSaved,
}: SignatureModalProps) {
  const [mode, setMode] = React.useState<"draw" | "replay">(
    signed ? "replay" : "draw",
  );
  const [record, setRecord] = React.useState<SignatureRecord | null>(null);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [hasDrawn, setHasDrawn] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const ctxRef = React.useRef<CanvasRenderingContext2D | null>(null);
  const strokesRef = React.useRef<SignaturePoint[][]>([]);
  const activeRef = React.useRef<{
    pointerId: number;
    last: SignaturePoint;
    mid: SignaturePoint;
  } | null>(null);
  const closeTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!signed) return;
    let active = true;
    getSignatureRecord(member.id)
      .then((saved) => {
        if (!active) return;
        if (saved?.paths.length) {
          setRecord(saved);
          setMode("replay");
        } else {
          setMode("draw");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signed, member.id]);

  React.useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    },
    [],
  );

  const paintStrokes = React.useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.strokeStyle = "#111111";
    ctx.fillStyle = "#111111";
    ctx.lineWidth = INK_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const points of strokesRef.current) {
      if (!points.length) continue;
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, INK_WIDTH / 2, 0, Math.PI * 2);
      ctx.fill();
      let last = points[0];
      let mid = points[0];
      for (let i = 1; i < points.length; i++) {
        const p = points[i];
        const nextMid = {
          x: (last.x + p.x) / 2,
          y: (last.y + p.y) / 2,
        };
        ctx.beginPath();
        ctx.moveTo(mid.x, mid.y);
        ctx.quadraticCurveTo(last.x, last.y, nextMid.x, nextMid.y);
        ctx.stroke();
        last = p;
        mid = nextMid;
      }
      if (points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(mid.x, mid.y);
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
    }
  }, []);

  // Canvas backing store is scaled by devicePixelRatio; strokes stay in CSS px
  // so the saved SVG viewBox matches the canvas size exactly on replay.
  React.useEffect(() => {
    if (mode !== "draw") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctxRef.current = ctx;
      paintStrokes(ctx);
    };

    setup();
    const ro = new ResizeObserver(setup);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [mode, paintStrokes]);

  const pointOf = (e: React.PointerEvent<HTMLCanvasElement>): SignaturePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  // Ignore non-primary pointers and broad palm contacts while drawing.
  const canDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary) return false;
    const active = activeRef.current;
    if (active && active.pointerId !== e.pointerId) return false;
    if (e.pointerType === "touch" && Math.max(e.width, e.height) > 36) {
      return false;
    }
    return true;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw(e)) return;
    const ctx = ctxRef.current;
    if (!ctx) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointOf(e);
    const stroke = [p];
    strokesRef.current.push(stroke);
    activeRef.current = { pointerId: e.pointerId, last: p, mid: p };
    ctx.beginPath();
    ctx.arc(p.x, p.y, INK_WIDTH / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasDrawn(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = activeRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    const ctx = ctxRef.current;
    if (!ctx) return;
    const p = pointOf(e);
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    stroke?.push(p);
    const mid = {
      x: (active.last.x + p.x) / 2,
      y: (active.last.y + p.y) / 2,
    };
    ctx.beginPath();
    ctx.moveTo(active.mid.x, active.mid.y);
    ctx.quadraticCurveTo(active.last.x, active.last.y, mid.x, mid.y);
    ctx.stroke();
    active.last = p;
    active.mid = mid;
  };

  const endStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = activeRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    const ctx = ctxRef.current;
    if (ctx) {
      const p = active.last;
      if (active.mid.x !== p.x || active.mid.y !== p.y) {
        ctx.beginPath();
        ctx.moveTo(active.mid.x, active.mid.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
    activeRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const clear = () => {
    strokesRef.current = [];
    activeRef.current = null;
    const ctx = ctxRef.current;
    if (ctx) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    setHasDrawn(false);
  };

  const save = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn || saving) return;
    const strokes = strokesRef.current.map((s) => [...s]);
    if (!strokes.length) return;
    setSaving(true);
    canvas.toBlob(
      async (png) => {
        if (!png) {
          setSaving(false);
          return;
        }
        const rect = canvas.getBoundingClientRect();
        const saved: SignatureRecord = {
          strokes,
          paths: strokes.map(strokeToPath),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          strokeWidth: INK_WIDTH,
          png,
        };
        try {
          await saveSignatureRecord(member.id, saved);
          setRecord(saved);
          setMode("replay");
          onSaved(member);
          closeTimerRef.current = window.setTimeout(onClose, 2000);
        } finally {
          setSaving(false);
        }
      },
      "image/png",
    );
  };

  const beginSigningAgain = () => {
    strokesRef.current = [];
    activeRef.current = null;
    setConfirmReset(false);
    setHasDrawn(false);
    setMode("draw");
  };

  const replay = record ? replayTimings(record) : [];
  const role = member.type === "Teaching" ? "Teaching Staff" : "Non-Teaching Staff";
  const dx =
    typeof window === "undefined" ? 0 : (origin.x - window.innerWidth / 2) * 0.6;
  const dy =
    typeof window === "undefined" ? 0 : (origin.y - window.innerHeight / 2) * 0.6;

  return (
    <motion.div
      className="stage-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="stage-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Invitation and signature for ${member.name}`}
        initial={{ opacity: 0, scale: 0.55, x: dx, y: dy }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        exit={{ opacity: 0, scale: 0.65, x: dx, y: dy }}
        transition={{ type: "spring", damping: 26, stiffness: 280 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="stage-close"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={28} strokeWidth={2.5} aria-hidden="true" />
        </button>

        <p className="stage-label">ASTRA 2K26 · DEPARTMENT OF AI</p>
        <h2 className="stage-heading">Dear {member.name},</h2>
        <p className="stage-body">
          With great pleasure, we invite you to ASTRA 2K26, organised by the
          Department of Artificial Intelligence, Aditya Degree College,
          Gajuwaka. Our students come together for technical events that help
          them learn, build and compete. Your presence and blessings will
          inspire them. Please sign below to mark your support.
        </p>
        {eventLine ? <p className="stage-event-line">{eventLine}</p> : null}

        <div className="stage-canvas-wrap">
          <div className="stage-baseline" aria-hidden="true" />
          <span className="stage-x" aria-hidden="true">
            x
          </span>
          {mode === "draw" ? (
            <>
              <canvas
                ref={canvasRef}
                className="stage-canvas"
                aria-label="Signing area"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
                onLostPointerCapture={() => {
                  activeRef.current = null;
                }}
              />
            </>
          ) : (
            <div className="stage-replay" aria-label={`Signature of ${member.name}`}>
              {replay.map((part, i) => (
                <Signature
                  key={i}
                  path={part.path}
                  viewBox={`0 0 ${record!.width} ${record!.height}`}
                  strokeWidth={record!.strokeWidth}
                  duration={part.duration}
                  delay={part.delay}
                  ariaLabel={`Signature stroke ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="stage-signature-meta">
          <div className="stage-signature-name">{member.name}</div>
          <div className="stage-signature-role">{role}</div>
        </div>

        <div className="stage-actions">
          {mode === "draw" ? (
            <>
              <button
                type="button"
                className="stage-btn stage-btn-secondary"
                onClick={clear}
              >
                Clear
              </button>
              <button
                type="button"
                className="stage-btn stage-btn-primary"
                disabled={!hasDrawn || saving}
                onClick={save}
              >
                Save Signature
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="stage-btn stage-btn-secondary"
                onClick={() => setConfirmReset(true)}
              >
                Sign again
              </button>
              <button
                type="button"
                className="stage-btn stage-btn-primary"
                onClick={onClose}
              >
                Done
              </button>
            </>
          )}
        </div>

        <AnimatePresence>
          {confirmReset ? (
            <motion.div
              className="stage-confirm"
              role="alertdialog"
              aria-modal="true"
              aria-label="Replace saved signature"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <p className="stage-confirm-title">Replace your signature?</p>
              <p className="stage-confirm-body">
                Signing again will erase your saved signature for {member.name}.
              </p>
              <div className="stage-actions">
                <button
                  type="button"
                  className="stage-btn stage-btn-secondary"
                  onClick={() => setConfirmReset(false)}
                >
                  Keep
                </button>
                <button
                  type="button"
                  className="stage-btn stage-btn-primary"
                  onClick={beginSigningAgain}
                >
                  Yes, sign again
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
