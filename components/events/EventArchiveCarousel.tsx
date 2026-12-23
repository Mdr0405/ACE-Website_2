"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface EventArchiveCarouselProps {
  eventName: string;
  images: string[];
}

/**
 * Auto-rotating 2-second image carousel with smooth crossfade and slide indicators,
 * matching the Products page spread style under the "Event Archive" section.
 */
export function EventArchiveCarousel({ eventName, images }: EventArchiveCarouselProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeIndex = images.length > 0 ? activeSlide % images.length : 0;

  useEffect(() => {
    if (images.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % images.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [images.length, isPaused]);

  if (images.length === 0) return null;

  const goPrev = () => setActiveSlide((prev) => (prev - 1 + images.length) % images.length);
  const goNext = () => setActiveSlide((prev) => (prev + 1) % images.length);

  return (
    <section
      aria-labelledby="event-archive-heading"
      className="mt-20 border-t border-border pt-12 sm:mt-24 sm:pt-14"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label text-muted-foreground">Moments</p>
          <h2
            id="event-archive-heading"
            className="mt-2 font-display text-[clamp(2rem,4.5vw,3.5rem)] leading-[0.95] tracking-[-0.03em]"
          >
            Event Archive
          </h2>
        </div>
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          {images.length} {images.length === 1 ? "photo" : "photos"} · Hover to pause
        </p>
      </div>

      <figure className="mt-8">
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="max-w-4xl overflow-hidden border border-foreground bg-zinc-950"
        >
          <div className="flex items-center justify-between gap-4 border-b border-foreground/20 px-3.5 py-2">
            <div className="flex items-center gap-1.5">
              {images.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  aria-label={`Show archive photo ${dotIdx + 1}`}
                  onClick={() => setActiveSlide(dotIdx)}
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    dotIdx === safeIndex
                      ? "w-5 bg-primary"
                      : "w-2 bg-foreground/30 hover:bg-foreground/60"
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                {eventName} · {String(safeIndex + 1).padStart(2, "0")}/
                {String(images.length).padStart(2, "0")}
              </span>
              {images.length > 1 && (
                <div className="flex items-center gap-1 border-l border-foreground/20 pl-2">
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={goPrev}
                    className="inline-flex size-6 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={goNext}
                    className="inline-flex size-6 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
            {images.map((src, idx) => (
              <img
                key={src}
                src={src}
                alt={`${eventName} archive photo ${idx + 1}`}
                loading={idx === 0 ? "eager" : "lazy"}
                className={cn(
                  "absolute inset-0 size-full object-cover transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  idx === safeIndex
                    ? "scale-100 opacity-100"
                    : "pointer-events-none scale-[1.03] opacity-0"
                )}
              />
            ))}
          </div>
        </div>
      </figure>
    </section>
  );
}
