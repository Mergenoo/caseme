"use client";

import DesignCanvas from "./DesignCanvas";

export default function RightPanel() {
  return (
    <section className="studio-panel artwork-panel" id="artwork" aria-labelledby="artwork-title">
      <h2 id="artwork-title">Artwork</h2>
      <DesignCanvas />
    </section>
  );
}
