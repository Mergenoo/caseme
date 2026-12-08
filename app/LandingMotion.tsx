"use client";

import { useEffect } from "react";

export default function LandingMotion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        element.dataset.arrived = "";
        observer.unobserve(element);
      }
    }, { threshold: 0.12 });

    document.querySelectorAll<HTMLElement>("main section, footer").forEach((section) => {
      section.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element, index) => {
        element.style.setProperty("--reveal-delay", `${Math.min(index, 3) * 65}ms`);
        reveal.observe(element);
      });
    });
    return () => reveal.disconnect();
  }, []);
  return null;
}
