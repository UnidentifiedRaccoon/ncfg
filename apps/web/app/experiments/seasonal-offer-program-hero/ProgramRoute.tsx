"use client";

import { useInView } from "motion/react";
import Image from "next/image";
import { useEffect, useRef } from "react";

import { useDocumentVisible, useReducedMotion } from "@/shared/lib/motion";

import { programMaterials, programOrder } from "./program-materials";
import styles from "./program-route.module.css";

const routes = {
  arch: {
    viewBox: "0 0 1000 1000",
    curve: "M 105 730 Q 88 603 148 444 T 322 205 Q 410 120 500 120 T 678 205 Q 795 258 852 444 T 922 730",
  },
  rowLine: {
    viewBox: "0 0 1000 100",
    curve: "M 125 65 Q 190 51 250 48 T 375 42 Q 440 37 500 37 T 625 42 Q 690 44 750 48 T 901 65",
  },
  columnLine: {
    viewBox: "0 0 16 400",
    curve: "M 8 50 V 100 V 200 V 300 V 350",
  },
};

function RouteLine({ layout, playing }: { layout: keyof typeof routes; playing: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(svgRef, { amount: layout === "columnLine" ? "some" : 0.55 });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (playing && inView) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }, [playing, inView]);

  const arrowId = `program-${layout}-arrow`;
  const pathId = `program-${layout}-path`;
  const { curve, viewBox } = routes[layout];
  const mobile = layout === "columnLine";

  return (
    <svg ref={svgRef} aria-hidden="true" className={styles[layout]}
      viewBox={viewBox} preserveAspectRatio="none">
      <defs>
        <marker id={arrowId} viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="5" refY="5" orient="auto">
          <path d="m2 1 5 4-5 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>
      <path id={pathId} d={curve} fill="none" stroke="currentColor" strokeWidth={mobile ? 1.5 : 2.5}
        vectorEffect="non-scaling-stroke" markerMid={`url(#${arrowId})`} />
      <circle className={styles.traveler} r={mobile ? 3.5 : 0.1} fill="currentColor" stroke="currentColor"
        strokeWidth={mobile ? 0 : 10} vectorEffect="non-scaling-stroke">
        <animateMotion dur="7s" repeatCount="indefinite" calcMode="linear"
          keyTimes="0;0.08;0.92;1" keyPoints="0;0;1;1">
          <mpath href={`#${pathId}`} />
        </animateMotion>
      </circle>
    </svg>
  );
}

export function ProgramRoute() {
  const reduced = useReducedMotion();
  const visible = useDocumentVisible();
  const routePlaying = visible && !reduced;

  return (
    <div className={styles.scene} role="group" aria-label="Этапы программы">
      <RouteLine layout="arch" playing={routePlaying} />
      <RouteLine layout="rowLine" playing={routePlaying} />
      <RouteLine layout="columnLine" playing={routePlaying} />
      <ol className={styles.track} role="list" aria-label="Материалы по порядку">
        {programOrder.map((kind) => {
          const { label, image, description } = programMaterials[kind];
          return (
            <li key={kind} className={styles.item} data-kind={kind}>
              <Image src={image} width={image.width} height={image.height} alt=""
                sizes="(max-width: 767px) 104px, (max-width: 1279px) 25vw, 335px" draggable={false} />
              <div className={styles.caption}>
                <span className={styles.materialName}>{label}</span>
                <p className={styles.description}>{description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
