"use client";

type AudioVisualizerProps = {
  active?: boolean;
  bars?: number;
  compact?: boolean;
};

export default function AudioVisualizer({ active = false, bars = 4, compact = false }: AudioVisualizerProps) {
  const barCount = Math.max(3, Math.min(6, bars));
  const containerClasses = compact ? "h-10 gap-1.5" : "h-32 gap-3";
  const barWidth = compact ? "w-1.5" : "w-2";

  return (
    <div
      aria-hidden
      className={`flex items-end justify-center ${containerClasses}`}
    >
      {Array.from({ length: barCount }).map((_, index) => (
        <span
          key={index}
          data-index={index}
          className={`equalizer-bar ${barWidth} rounded-full bg-white/80 transition-all duration-300 ${
            active ? "opacity-100" : "opacity-40"
          }`}
          style={{
            height: active ? `${60 + index * 10}%` : "35%",
            animationPlayState: active ? "running" : "paused",
          }}
        />
      ))}
    </div>
  );
}
