import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { scoreLabel, scoreTone } from "@/lib/analysis-types";

const toneClass = {
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
} as const;

export function ScoreRing({
  score,
  size = 200,
  label = "ATS score",
  className,
}: {
  score: number;
  size?: number;
  label?: string;
  className?: string;
}) {
  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const timeout = window.setTimeout(() => setAnimated(score), 80);
    return () => window.clearTimeout(timeout);
  }, [score]);

  const stroke = size * 0.075;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animated / 100) * circumference;
  const tone = scoreTone(score);

  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          className="stroke-secondary"
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          className={cn("transition-[stroke-dashoffset] duration-1000 ease-out", toneClass[tone])}
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display text-4xl font-semibold tabular-nums">{Math.round(animated)}%</div>
          <div className="mt-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className={cn("text-sm font-semibold", toneClass[tone])}>{scoreLabel(score)}</div>
        </div>
      </div>
    </div>
  );
}
