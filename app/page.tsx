import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, ArrowUpRight, AudioLines, Box, CalendarDays, CirclePlay, Dna, Download, Infinity as InfinityIcon, Layers3, Link2, Plus, Smartphone, Waves } from "lucide-react";
import { PHONES } from "@/lib/catalog";
import { designLabPath, labHref, labSections } from "@/lib/lab/navigation";
import { patternPresets, presetHref } from "@/lib/lab/presets";
import { STUDIO_PATH } from "@/lib/starters";
import LandingMotion from "./LandingMotion";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "Mecase | Generative phone case studio",
  description: "Turn memories, sound, and patterns into original iPhone case geometry. Create in five generative labs, preview in 3D, and export your design.",
};

const labs = [
  { key: "life", icon: CalendarDays, description: "Turn memories, places, and milestones into relief." },
  { key: "sound", icon: AudioLines, description: "Convert music or your voice into 3D geometry." },
  { key: "physics", icon: Activity, description: "Explore trade-offs in strength, weight, and material." },
  { key: "connected", icon: Link2, description: "Create one continuous design across several phones." },
  { key: "evolution", icon: Dna, description: "Breed and mutate patterns with Case DNA." },
] as const;

const steps = [
  { icon: Smartphone, title: "Choose your phone", detail: "Pick a supported iPhone and a pattern family, or open a lab to start from sound, memories, or a shared composition." },
  { icon: Waves, title: "Shape the surface", detail: "Adjust the relief and turn the live model to inspect the shell, camera opening, and edges." },
  { icon: Download, title: "Save or export", detail: "Keep the recipe as Case DNA, or export an STL or 3MF mesh for fit and print trials." },
];

const supportedPhones = new Intl.ListFormat("en", { type: "conjunction" }).format(PHONES.map(({ name }) => name));
const questions = [
  { title: "Which phones can I design for?", detail: `The studio supports ${supportedPhones}.` },
  { title: "Where are my designs saved?", detail: "Saved designs stay in this browser. Export Case DNA to keep a portable recipe for your generative case." },
  { title: "What can I export?", detail: "The Design Lab exports STL, 3MF, and Case DNA. The Original Artwork Studio exports PNG artwork. Check the prototype dimensions and fit before printing a shell." },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <LandingMotion />
      <a href="#main" className={styles.skip}>Skip to content</a>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="Mecase home"><Box size={24} aria-hidden="true" />mecase</Link>
        <nav aria-label="Main navigation" className={styles.navigation}>
          <a href="#labs">Generative Design Lab</a>
          <a href="#starters">Starter Designs</a>
          <a href="#how-it-works">How It Works</a>
        </nav>
        <Link href={designLabPath} className={styles.headerAction}>Open design studio <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>

      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroCopy} data-reveal>
            <span className={styles.eyebrow}>Generative phone case studio</span>
            <h1 id="hero-heading">Designed by you.<br />Generated <em>differently.</em></h1>
            <p>Turn your life, music, ideas, and data into a one-of-a-kind phone case with generative design.</p>
            <div className={styles.heroActions}>
              <Link href={designLabPath} className={styles.primary}>Open design studio <ArrowUpRight size={18} aria-hidden="true" /></Link>
              <a href="#how-it-works" className={styles.heroSecondary}><CirclePlay size={22} aria-hidden="true" /> See how it works</a>
            </div>
            <ul className={styles.heroFacts} aria-label="Studio features">
              <li><Box size={21} aria-hidden="true" /><span><strong>5 creative labs</strong><small>Start from what inspires you</small></span></li>
              <li><InfinityIcon size={21} aria-hidden="true" /><span><strong>Case DNA</strong><small>Save, remix, and combine</small></span></li>
              <li><Layers3 size={21} aria-hidden="true" /><span><strong>3D export</strong><small>Download STL or 3MF</small></span></li>
            </ul>
          </div>
          <div className={styles.heroVisual} data-reveal>
            <Image src="/lab/case-collection.jpg" alt="Three sculpted phone cases in ivory, sage, and charcoal on a limestone pedestal" fill priority sizes="(max-width: 550px) 100vw, 55vw" />
          </div>
        </section>

        <section id="labs" className={styles.labs} aria-labelledby="labs-heading">
          <div className={styles.sectionIntro}>
            <div><span className={styles.eyebrow}>The generative labs</span><h2 id="labs-heading">Five ways to create<br />your case.</h2></div>
            <p>From your daily life to your favorite song, each lab turns something personal into a physical design.</p>
          </div>
          <ul className={styles.labGrid}>
            {labs.map(({ key, icon: Icon, description }) => (
              <li key={key} data-reveal>
                <Link href={labHref(key)} className={styles.labCard}>
                  <span className={styles.labImage} aria-hidden="true" />
                  <div className={styles.labCardBody}>
                    <Icon size={20} aria-hidden="true" />
                    <div><h3>{labSections[key]}</h3><p>{description}</p></div>
                    <ArrowUpRight size={15} className={styles.labArrow} aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className={styles.labLinks}>
            <Link href={labHref("saved")}>Saved designs <ArrowRight size={15} aria-hidden="true" /></Link>
            <Link href={STUDIO_PATH}>Original Artwork Studio <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
        </section>

        <section id="starters" className={styles.starters} aria-labelledby="starters-heading">
          <div className={styles.sectionIntro}>
            <h2 id="starters-heading">Starter designs</h2>
            <p>Pick a sculpted case and make it yours. Each starter opens as an editable 3D recipe in the Design Studio.</p>
          </div>
          <ul className={styles.gallery}>
            {patternPresets.map((preset) => (
              <li key={preset.slug} data-reveal>
                <Link href={presetHref(preset)} className={styles.galleryLink} aria-label={`Edit ${preset.name} in the Design Studio`}>
                  <div className={styles.galleryImage}>
                    <Image src={`/lab/starters/${preset.slug}.jpg`} alt="" fill sizes="(max-width: 550px) 90vw, (max-width: 870px) 44vw, 30vw" />
                  </div>
                  <div className={styles.galleryLabel}>
                    <div><h3>{preset.name}</h3><p>{preset.description}</p></div>
                    <ArrowUpRight size={19} aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="how-it-works" className={styles.process} aria-labelledby="process-heading">
          <div className={styles.processInner}>
            <div className={styles.processHeader}>
              <h2 id="process-heading">How it works</h2>
              <Link href={designLabPath} className={styles.primary}>Open design studio <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            <ol className={styles.steps}>{steps.map(({ icon: Icon, title, detail }) => (
              <li key={title} data-reveal><Icon size={23} aria-hidden="true" /><h3>{title}</h3><p>{detail}</p></li>
            ))}</ol>
          </div>
        </section>

        <section id="faq" className={styles.faq} aria-labelledby="faq-heading">
          <h2 id="faq-heading">Studio questions</h2>
          <div className={styles.questions}>
            {questions.map(({ title, detail }) => <details key={title}><summary>{title}<Plus size={18} aria-hidden="true" /></summary><p>{detail}</p></details>)}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <Link href="/" className={styles.brand} aria-label="Mecase home"><Box size={24} aria-hidden="true" />mecase</Link>
          <nav aria-label="Footer navigation"><Link href={designLabPath}>Design Lab</Link><Link href={STUDIO_PATH}>Artwork Studio</Link><a href="#faq">FAQs</a></nav>
        </div>
      </footer>
    </div>
  );
}
