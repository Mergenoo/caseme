import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { PHONES } from "@/lib/catalog";
import { STARTERS, STUDIO_PATH, starterHref, starterImage } from "@/lib/starters";
import LandingMotion from "./LandingMotion";
import StarterPreview from "./StarterPreview";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "Mecase | Design your own iPhone case",
  description: "Make a phone case with your own photos, text, and colors. Try an editable starter design, preview your case in 3D, and export the artwork.",
};

const steps = [
  { title: "Pick your phone", detail: "Choose a model, case style, and finish. The preview updates as you go." },
  { title: "Make it yours", detail: "Upload a photo, add text, or change the artwork in a starter design. Each layer can move, scale, and rotate." },
  { title: "Check the placement", detail: "Turn your case in 3D to see how the design sits around the cameras and edges, then download the artwork as a PNG." },
];

const supportedPhones = new Intl.ListFormat("en", { type: "conjunction" }).format(PHONES.map(({ name }) => name));

const questions = [
  { title: "Which phones can I design for?", detail: `The studio supports ${supportedPhones}.` },
  { title: "Where is my design saved?", detail: "Save design keeps your latest draft in this browser. Your photos are processed on your device. Download PNG exports a copy of your artwork." },
  { title: "How do I get a printed case?", detail: "Download the artwork from the studio and check the print dimensions and file requirements with your case printer." },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <LandingMotion />
      <a href="#main" className={styles.skip}>Skip to content</a>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="Mecase home">
          <span className={styles.mark} aria-hidden="true" /> mecase
        </Link>
        <nav aria-label="Main navigation" className={styles.navigation}>
          <Link href={STUDIO_PATH}>Artwork studio</Link>
          <a href="#starters">Starter designs</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <Link href="/design-lab" className={styles.headerAction}>Open Design Lab <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>

      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroCopy}>
            <h1 id="hero-heading" data-reveal>Make a case<br /> of your own.</h1>
            <p data-reveal>Turn sounds, memories, and patterns into an iPhone case. Preview the design in 3D and export the mesh.</p>
            <div className={styles.heroActions} data-reveal>
              <Link href="/design-lab" className={styles.primary}>Start designing <ArrowUpRight size={19} aria-hidden="true" /></Link>
              <a href="#starters" className={styles.heroSecondary}>
                Browse starters <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <StarterPreview />
        </section>

        <section id="starters" className={styles.starters} aria-labelledby="starters-heading">
          <div className={styles.sectionIntro}>
            <h2 id="starters-heading" data-reveal>Starter designs</h2>
            <p data-reveal>Open a design in the studio and make it your own. The colors, graphics, and lettering are editable.</p>
          </div>
          <ul className={styles.gallery}>
            {STARTERS.map((starter) => (
              <li key={starter.id} data-reveal>
                <Link href={starterHref(starter)} className={styles.galleryLink} aria-label={`Edit ${starter.name} in the studio`}>
                  <div className={styles.galleryImage} style={{ backgroundColor: starter.stage }}>
                    <Image src={starterImage(starter)} alt="" fill sizes="(max-width: 540px) 90vw, 31vw" unoptimized />
                  </div>
                  <div className={styles.galleryLabel}>
                    <div>
                      <h3>{starter.name}</h3>
                      <p>{starter.description}</p>
                    </div>
                    <ArrowUpRight size={22} aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="how-it-works" className={styles.process} aria-labelledby="process-heading">
          <div className={styles.processInner}>
            <div>
              <h2 id="process-heading" data-reveal>How it works</h2>
              <Link href={STUDIO_PATH} className={styles.processLink} data-reveal>Open artwork studio <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
            <ol className={styles.steps}>
              {steps.map(({ title, detail }) => (
                <li key={title}>
                  <h3 data-reveal>{title}</h3>
                  <p data-reveal>{detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="faq" className={styles.faq} aria-labelledby="faq-heading">
          <h2 id="faq-heading" data-reveal>Good to know</h2>
          <div className={styles.questions}>
            {questions.map(({ title, detail }) => (
              <details key={title} data-reveal>
                <summary>{title}<Plus size={23} aria-hidden="true" /></summary>
                <p>{detail}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <Link href="/" className={styles.brand} aria-label="Mecase home" data-reveal>
            <span className={styles.mark} aria-hidden="true" /> mecase
          </Link>
          <nav aria-label="Footer navigation" data-reveal>
            <Link href="/design-lab">Design Lab</Link>
            <a href="#starters">Starter designs</a>
            <a href="#faq">FAQs</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
