"use client";

import type { Starter } from "@/lib/starters";
import DesignCanvas from "./DesignCanvas";

export default function RightPanel({ starter }: { starter?: Starter }) {
  return (
    <section className="studio-panel artwork-panel" id="artwork" aria-labelledby="artwork-title">
      <h2 id="artwork-title">Artwork</h2>
      <DesignCanvas starter={starter} />
    </section>
  );
}
