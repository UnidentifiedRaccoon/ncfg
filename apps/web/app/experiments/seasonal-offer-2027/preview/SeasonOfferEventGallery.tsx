import Image from "next/image";

import { cn } from "@/shared/lib/cn";

const assetPath = "/experiments/seasonal-offer-2027/events";

const photos = {
  // Elena Shagarova's post: https://t.me/shagarova_guide/913?single
  practice: {
    image: {
      src: `${assetPath}/finfin-2026.jpg`,
      width: 800,
      height: 533,
    },
    alt: "Елена Шагарова выступает у экрана, перед ней сидят участники практикума.",
    title: "Практикум «Московский финансовый код»",
    context: "Елена Шагарова на ФИНФИН 2026",
  },
  // Photo by Svetlana Pavlichenko: https://bosfera.ru/bo/kogda-dengi-zagovorili-na-yazyke-emociy
  audience: {
    image: {
      src: `${assetPath}/performance-audience.webp`,
      width: 700,
      height: 468,
    },
    alt: "Взрослые зрители сидят в театральном зале.",
    title: "«Деньги: свобода и зависимость»",
    context: "Зрители плейбэк-перформанса",
  },
  workbooks: {
    image: {
      src: `${assetPath}/vtb-workbooks.webp`,
      width: 1280,
      height: 960,
    },
    alt: "На столе лежат рабочие тетради, задания и материалы об инвестиционных инструментах.",
    title: "Рабочие тетради и задания",
    context: "Школа юного инвестора ВТБ",
  },
};

type GalleryPhoto = (typeof photos)[keyof typeof photos];

function EventPhoto({
  photo,
  featured = false,
  frameClassName,
  imageClassName,
}: {
  photo: GalleryPhoto;
  featured?: boolean;
  frameClassName?: string;
  imageClassName?: string;
}) {
  return (
    <figure
      className={cn(
        "min-w-0",
        featured && "min-[721px]:row-span-2 min-[721px]:flex min-[721px]:flex-col",
      )}
    >
      <div
        className={cn(
          "relative aspect-[3/2] overflow-hidden rounded-2xl bg-gray-100",
          featured ? "min-[721px]:aspect-auto min-[721px]:flex-1" : "min-[721px]:aspect-[1.84]",
          frameClassName,
        )}
      >
        <Image
          {...photo.image}
          alt={photo.alt}
          sizes={
            featured
              ? "(max-width: 720px) calc(100vw - 32px), (max-width: 1200px) 64vw, 742px"
              : "(max-width: 720px) calc(100vw - 32px), (max-width: 1200px) 32vw, 371px"
          }
          className={cn("absolute inset-0 size-full object-cover", imageClassName)}
        />
      </div>
      <figcaption className="mt-3 grid gap-0.5 leading-snug">
        <span
          className={cn(
            "font-semibold text-gray-900",
            featured && "min-[721px]:text-lg min-[721px]:leading-[1.25]",
          )}
        >
          {photo.title}
        </span>
        <span className="text-sm text-gray-600">{photo.context}</span>
      </figcaption>
    </figure>
  );
}

export function SeasonOfferEventGallery() {
  return (
    <section id="season-offer-events" aria-labelledby="projects-heading" className="col-span-full scroll-mt-20">
      <h3 id="projects-heading" className="mb-6 text-2xl leading-tight font-medium tracking-tight text-primary md:text-3xl">
        Примеры проектов НЦФГ
      </h3>
      <div className="grid gap-6 min-[721px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <EventPhoto photo={photos.practice} featured />
        <EventPhoto photo={photos.audience} imageClassName="object-[center_44%]" />
        <EventPhoto
          photo={photos.workbooks}
          frameClassName="aspect-[4/3]"
          imageClassName="object-[center_58%]"
        />
      </div>
    </section>
  );
}
