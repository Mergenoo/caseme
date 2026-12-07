import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { PHONES } from "@/lib/catalog";
import styles from "./landing.module.css";
import LandingMotion from "./LandingMotion";

export const metadata: Metadata = {
  title: "CaseMe | Design your own phone case",
  description: "Make a custom phone case with your photos, text, and colors, then preview it in 3D.",
};

const studio = "/case-simulator";
const caseImages = [
  { src: "/examples/iphone-16-pro.jpg", alt: "Lime silicone case with a raised rim around three cameras" },
  { src: "/examples/iphone-15.jpg", alt: "Orange hard plastic case with two diagonal rear cameras" },
  { src: "/examples/samsung-s24-ultra.jpg", alt: "Plum armor case with squared corners and individual camera cutouts" },
];
const steps = [
  { title: "Choose a fit", detail: "Pick your phone, then choose a case style, finish, and color." },
  { title: "Add your artwork", detail: "Upload a photo or add text. Drag, scale, and rotate each layer." },
  { title: "Check it in 3D", detail: "Turn the case to see the edges. Save your design or download the artwork as a PNG." },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <LandingMotion />
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>CaseMe</Link>
        <nav aria-label="Main navigation">
          <a href="#phones">Supported phones</a>
          <a href="#how-it-works">How it works</a>
        </nav>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroTop}>
            <div className={styles.headlineCrop}>
              <h1 id="hero-heading" data-reveal>Design your<br /> phone case.</h1>
            </div>
            <div className={styles.intro}>
              <p data-reveal>Put your photos, colors, and text on a phone case you can turn around in 3D.</p>
              <Link href={studio} className={styles.primary} data-reveal>
                Open the studio <ArrowUpRight size={21} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <figure className={styles.heroImage} data-reveal>
            <Image src="/caseme-hero.webp" alt="Three CaseMe cover designs in lime, orange, and plum"
              fill priority sizes="(max-width: 768px) 94vw, 96vw" unoptimized />
          </figure>
        </section>

        <section id="phones" className={styles.models} aria-labelledby="models-heading">
          <div className={styles.modelInner}>
            <div className={styles.sectionHeading}>
              <h2 id="models-heading" data-reveal>Supported phones</h2>
              <a href="#how-it-works" aria-label="See how it works" className={styles.down} data-reveal>
                <ArrowDown size={25} aria-hidden="true" />
              </a>
            </div>
            <ul className={styles.modelList}>
              {PHONES.map((phone, index) => (
                <li key={phone.id} data-reveal>
                  <Image src={caseImages[index].src} alt={caseImages[index].alt}
                    width={1280} height={1120} sizes="(max-width: 600px) 90vw, 32vw" unoptimized />
                  <span>{phone.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className={styles.steps} aria-labelledby="steps-heading">
          <h2 id="steps-heading" data-reveal>How it works</h2>
          <ol>
            {steps.map(({ title, detail }) => (
              <li key={title}>
                <h3 data-reveal>{title}</h3>
                <p data-reveal>{detail}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <p data-reveal>CaseMe is a school project.</p>
          <Link href={studio} className={styles.primary} data-reveal>
            Open the studio <ArrowUpRight size={21} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.footerName} aria-hidden="true" data-reveal>CaseMe</div>
      </footer>
    </div>
  );
}
