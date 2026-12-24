"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
const concepts = [
  [
    "brick",
    "The Brick House",
    "اینٹوں کا گھر",
    "Residential",
    "رہائشی",
    "A screen of perforated brick shades the terrace while the rooms open onto a courtyard framed by mature trees.",
    "جالی دار اینٹیں چھت پر سایہ کرتی ہیں اور کمرے درختوں سے گھرے صحن کی طرف کھلتے ہیں۔",
  ],
  [
    "arcade",
    "The Arcade",
    "محرابیں",
    "Commercial",
    "تجارتی",
    "Deep terracotta arches give each office a recessed window and bring a human scale to the street frontage.",
    "گہری محرابیں ہر دفتر کی کھڑکی کو سایہ دیتی ہیں اور عمارت کے سامنے کی شکل کو نمایاں کرتی ہیں۔",
  ],
  [
    "atrium",
    "The Lightwell",
    "روشندان",
    "Interiors",
    "اندرونی ڈیزائن",
    "A circular skylight follows the curve of the staircase, bringing daylight into the centre of the home.",
    "گول روشندان سیڑھیوں کے خم کے ساتھ گھر کے وسط میں قدرتی روشنی پہنچاتا ہے۔",
  ],
];
export type FeaturedWork = {
  src: string;
  title: string;
  category: string;
  note: string;
  url?: string;
};
export default function Work({
  ur,
  featured,
}: {
  ur: boolean;
  featured: FeaturedWork[];
}) {
  const items: FeaturedWork[] = featured.length
    ? featured
    : concepts.map(([file, en, u, category, categoryUr, copy, copyUr]) => ({
        src: "/studies/" + file + ".webp",
        title: ur ? u : en,
        category: ur ? categoryUr : category,
        note: ur ? copyUr : copy,
      }));
  const [slide, set] = useState(0);
  const index = slide % items.length;
  const dialog = useRef<HTMLDialogElement>(null);
  const { src, title, category, note, url } = items[index];
  const count = (value: number) => String(value).padStart(2, "0");
  const step = (delta: number) =>
    set((index + delta + items.length) % items.length);
  const arrows = items.length > 1 && (
    <div className="work-arrows" dir="ltr">
      <button
        aria-label={ur ? "پچھلا" : "Previous image"}
        onClick={() => step(-1)}
      >
        <ArrowLeft />
      </button>
      <button aria-label={ur ? "اگلا" : "Next image"} onClick={() => step(1)}>
        <ArrowRight />
      </button>
    </div>
  );
  return (
    <section
      className="work-gallery"
      aria-label={ur ? "ہمارا کام" : "Our work"}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      <div className="work-heading">
        <h1>{ur ? "ہمارا کام" : "Our work"}</h1>
        {items.length > 1 && (
          <div>
            {items.map((item, i) => (
              <button
                key={item.url || item.src}
                aria-label={item.title}
                aria-pressed={i === index}
                onClick={() => set(i)}
              >
                {item.url ? count(i + 1) : item.category}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="work-frame">
        <Image key={src} src={src} fill priority unoptimized alt={title} />
        <button
          className="expand-work"
          aria-label={ur ? "بڑی تصویر" : "Expand image"}
          onClick={() => dialog.current?.showModal()}
        >
          <Maximize2 />
        </button>
        <div className="work-info" aria-live="polite">
          <div>
            {url ? category : ur ? "تصوراتی ڈیزائن" : "Design concept"}　
            <bdi dir="ltr">
              {count(index + 1)} / {count(items.length)}
            </bdi>
          </div>
          <h2>{title}</h2>
          <p>{note}</p>
          {url && <a href={url}>{ur ? "تفصیل دیکھیں" : "View project"} ↗</a>}
        </div>
        {arrows}
      </div>
      <dialog ref={dialog} aria-label={title}>
        <div>
          <b>{title}</b>
          {arrows}
          <button
            aria-label={ur ? "بند کریں" : "Close"}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <Image src={src} alt={title} width={1536} height={900} unoptimized />
      </dialog>
    </section>
  );
}
