"use client";

import { preferredScrollBehavior } from "@/shared/lib/motion";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import type { CertificateData } from "@/shared/api/certificates";
import { cn } from "@/shared/lib/cn";
import type { RecommendationLettersRailProps } from "./types";

const PREVIEW_LABEL_CLASS =
  "inline-flex items-center rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-white";

function RailControlButton({
  direction,
  disabled,
  onClick,
  controls,
}: {
  direction: "prev" | "next";
  disabled: boolean;
  onClick: () => void;
  controls: string;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  const label =
    direction === "prev"
      ? "Прокрутить галерею влево"
      : "Прокрутить галерею вправо";

  return (
    <button
      type="button"
      aria-label={label}
      aria-controls={controls}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-white text-primary transition-colors enabled:hover:border-primary/40 enabled:hover:bg-slate-50 disabled:opacity-40"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

function DocumentPreviewFallback({ letter }: { letter: CertificateData }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-primary"
    >
      <FileText className="size-10" aria-hidden="true" />
      <p className="font-semibold">{letter.fileType}</p>
      <p className="text-sm text-muted">Открыть оригинал документа</p>
    </div>
  );
}

function LetterPreview({ letter }: { letter: CertificateData }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-slate-100">
      {letter.previewImageUrl ? (
        <Image
          src={letter.previewImageUrl}
          alt=""
          fill
          loading="lazy"
          sizes="(max-width: 639px) 86vw, (max-width: 1023px) 316px, 338px"
          className="object-contain"
        />
      ) : (
        <DocumentPreviewFallback letter={letter} />
      )}

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <span className={cn(PREVIEW_LABEL_CLASS, "gap-1.5")}>
          <FileText className="size-3.5" aria-hidden="true" />
          {letter.fileType}
        </span>
        {letter.year && <span className={PREVIEW_LABEL_CLASS}>{letter.year}</span>}
      </div>

      <div className="absolute inset-x-0 bottom-0 p-3">
        <span className={cn(PREVIEW_LABEL_CLASS, "max-w-full")} title={letter.company}>
          <span className="truncate">{letter.company}</span>
        </span>
      </div>
    </div>
  );
}

function RecommendationLetterCard({
  letter,
  heading: Heading,
}: {
  letter: CertificateData;
  heading: NonNullable<RecommendationLettersRailProps["cardHeading"]>;
}) {
  return (
    <article className="shrink-0 basis-[86%] snap-start sm:basis-[350px] lg:basis-[372px]">
      <a
        href={letter.fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Открыть документ «${letter.title}» в новой вкладке`}
        className="block h-full rounded-xl border border-border bg-white p-3 transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-4"
      >
        <LetterPreview letter={letter} />
        <Heading className="mt-4 line-clamp-3 text-xl leading-tight font-semibold tracking-tight text-primary md:text-2xl">
          {letter.title}
        </Heading>
      </a>
    </article>
  );
}

export function RecommendationLettersRail({
  items,
  className,
  cardHeading = "h3",
}: RecommendationLettersRailProps) {
  const railId = useId();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(items.length > 1);

  useEffect(() => {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    const syncControls = (): void => {
      const maxScrollLeft = track.scrollWidth - track.clientWidth;
      setCanScrollPrev(track.scrollLeft > 4);
      setCanScrollNext(maxScrollLeft - track.scrollLeft > 4);
    };

    syncControls();
    track.addEventListener("scroll", syncControls, { passive: true });
    window.addEventListener("resize", syncControls);

    return () => {
      track.removeEventListener("scroll", syncControls);
      window.removeEventListener("resize", syncControls);
    };
  }, [items.length]);

  function scrollTrack(direction: "prev" | "next"): void {
    const track = trackRef.current;

    if (!track) {
      return;
    }

    const distance = Math.min(track.clientWidth * 0.9, 420);
    track.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: preferredScrollBehavior(),
    });
  }

  if (!items.length) {
    return (
      <div className="rounded-[28px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-[#475569]">
        Документы не найдены.
      </div>
    );
  }

  return (
    <div className={className}>
      <div
        id={railId}
        ref={trackRef}
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-1 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:gap-5"
      >
        {items.map((letter) => (
          <RecommendationLetterCard key={letter.id} letter={letter} heading={cardHeading} />
        ))}
      </div>

      <div className="mt-5 flex items-center justify-center gap-2 md:mt-6">
        <RailControlButton
          direction="prev"
          disabled={!canScrollPrev}
          onClick={() => scrollTrack("prev")}
          controls={railId}
        />
        <RailControlButton
          direction="next"
          disabled={!canScrollNext}
          onClick={() => scrollTrack("next")}
          controls={railId}
        />
      </div>
    </div>
  );
}
