"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { STARTERS, starterHref, starterImage } from "@/lib/starters";
import styles from "./landing.module.css";

export default function StarterPreview() {
  const [active, setActive] = useState(STARTERS[0]);

  return (
    <div className={styles.stage} style={{ backgroundColor: active.stage }} data-ui>
      <div className={styles.stageVisual}>
        <Image
          key={active.id}
          className={styles.stageImage}
          src={starterImage(active)}
          alt={`${active.name} case rendered in the Mecase studio`}
          fill
          sizes="(max-width: 700px) 92vw, 50vw"
          priority={active.id === STARTERS[0].id}
          unoptimized
          data-stage-image
        />
      </div>
      <div className={styles.stageBar} data-reveal>
        <Link href={starterHref(active)} className={styles.stageLink} aria-label={`Edit ${active.name} in the studio`}>
          {active.name} <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <div className={styles.stageSwatches} role="group" aria-label="Preview a starter design">
          {STARTERS.map((starter) => (
            <button key={starter.id}
              type="button"
              aria-label={`Show ${starter.name}`}
              aria-pressed={active.id === starter.id}
              onClick={() => setActive(starter)}
            >
              <span className={styles.swatch} style={{ backgroundColor: starter.config.caseColor }} aria-hidden="true" />
              <span className={styles.visuallyHidden}>Show {starter.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
