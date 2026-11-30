import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Box, Paintbrush, Smartphone } from "lucide-react";
import { CASE_TYPES, PHONES } from "@/lib/catalog";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "CaseMe | Design your own phone case",
  description: "Pick a case, make it yours, and see your design in live 3D with CaseMe.",
};

const simulator = "/case-simulator";

const steps = [
  {
    icon: Smartphone,
    title: "Pick your fit",
    description: `Choose your phone and a case style, from ${CASE_TYPES[0].name.toLowerCase()} to ${CASE_TYPES[2].name.toLowerCase()}.`,
  },
  {
    icon: Paintbrush,
    title: "Make it yours",
    description: "Choose a color and finish, then add your own text or images.",
  },
  {
    icon: Box,
    title: "See it in 3D",
    description: "Rotate your design to check every angle before adding it to your cart.",
  },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="CaseMe home">
          Case<span>Me</span>
        </Link>
        <nav aria-label="Main navigation" className={styles.nav}>
          <a href="#how-it-works" className={styles.navLink}>How it works</a>
          <Link href={simulator} className={styles.navButton}>
            Open designer <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.copy}>
            <h1 id="hero-heading">Your phone.<br />Your case.</h1>
            <p>Design a custom phone case with your colors, photos, and text. See how it looks in live 3D.</p>
            <Link href={simulator} className={styles.primary}>
              Design your case <ArrowUpRight size={21} aria-hidden="true" />
            </Link>
          </div>
          <figure className={styles.figure}>
            <Image
              src="/caseme-hero.webp"
              alt="Concept designs for custom phone cases in chartreuse, orange, and plum"
              fill
              priority
              unoptimized
            />
          </figure>
        </section>

        <section className={styles.models} aria-labelledby="models-heading">
          <h2 id="models-heading">Supported phones</h2>
          <ul>
            {PHONES.map((phone) => <li key={phone.id}>{phone.name}</li>)}
          </ul>
          <a href="#how-it-works" aria-label="See how it works" className={styles.down}>
            <ArrowDown size={21} aria-hidden="true" />
          </a>
        </section>

        <section id="how-it-works" className={styles.steps} aria-labelledby="steps-heading">
          <h2 id="steps-heading">How it works</h2>
          <ol>
            {steps.map(({ icon: Icon, title, description }) => (
              <li key={title}>
                <Icon size={30} strokeWidth={1.6} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link href="/" className={styles.brand} aria-label="CaseMe home">Case<span>Me</span></Link>
        <Link href={simulator} className={styles.primary}>
          Design your case <ArrowUpRight size={21} aria-hidden="true" />
        </Link>
      </footer>
    </div>
  );
}
