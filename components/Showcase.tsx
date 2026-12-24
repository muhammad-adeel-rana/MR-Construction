"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, MoveHorizontal } from "lucide-react";

const themes = [
  ["Residential", "رہائشی", "studies/arrival", "residential-construction"],
  ["Interiors", "اندرونی ڈیزائن", "studies/bedroom", "interior-design"],
  ["Turnkey", "مکمل تعمیر", "studies/pool", "turnkey-construction"],
];
export function Showcase({
  ur,
  services,
}: {
  ur: boolean;
  services: string[][];
}) {
  const [active, set] = useState(0);
  const [previous, remember] = useState("");
  const available = themes.filter((x) =>
    services.some(([slug]) => slug === x[3]),
  );
  if (!available.length) return null;
  const [, , img, slug] = available[active] ?? available[0];
  const service = services.find((x) => x[0] === slug)!;
  return (
    <section id="designs" className="wrap catalogue">
      <small>02 / {ur ? "تصوراتی ڈیزائن" : "Design concepts"}</small>
      <h2>{ur ? "مختلف انداز، ایک گھر" : "Explore the spaces"}</h2>
      <div className="choices">
        {available.map(([en, u], i) => (
          <button
            key={en}
            aria-pressed={i === active}
            onClick={() => {
              if (i !== active) {
                remember(img);
                set(i);
              }
            }}
          >
            {ur ? u : en}
          </button>
        ))}
      </div>
      <p className="design-note" key={slug}>
        {service[2]}
        <a className="work-link" href={(ur ? "/ur" : "/en") + "/projects"}>
          {ur ? "ہمارا کام دیکھیں" : "Explore our work"}
          <ArrowRight />
        </a>
      </p>
      <div className="mosaic" key={img}>
        <Image src={"/" + img + ".webp"} alt={service[1]} fill unoptimized />
        {previous && (
          <div className="tiles" aria-hidden="true" dir="ltr">
            {Array.from({ length: 25 }, (_, i) => (
              <i
                key={i}
                style={{
                  backgroundImage: "url(/" + previous + ".webp)",
                  backgroundPosition:
                    (i % 5) * 25 + "% " + Math.floor(i / 5) * 25 + "%",
                  animationDelay: ((i * 17) % 25) * 0.018 + "s",
                }}
              />
            ))}
          </div>
        )}
        <a href={(ur ? "/ur" : "/en") + "/services/" + slug}>
          {service[1]} <ArrowRight />
        </a>
      </div>
    </section>
  );
}
export function Room({ ur }: { ur: boolean }) {
  const [pan, set] = useState(50);
  const start = useRef({ x: 0, pan: 50 });
  function move(value: number) {
    set(Math.min(100, Math.max(0, value)));
  }
  const hint = ur ? "منظر دیکھنے کے لیے کھینچیں" : "Drag to look around";
  return (
    <section className="dark tour" id="interior">
      <small>05 / {ur ? "اندرونی ڈیزائن کا تصور" : "Interior concept"}</small>
      <h2>{ur ? "گھر کا اندرونی منظر" : "Step inside the hillside villa"}</h2>
      <p>
        <MoveHorizontal />
        {hint}
      </p>
      <div
        className="panorama"
        role="slider"
        aria-label={hint}
        aria-valuenow={Math.round(pan)}
        aria-valuemin={0}
        aria-valuemax={100}
        tabIndex={0}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, pan };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            move(
              start.current.pan +
                ((start.current.x - e.clientX) * 100) /
                  e.currentTarget.clientWidth,
            );
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(pan - 10);
          if (e.key === "ArrowRight") move(pan + 10);
          if (e.key === "Home") move(0);
          if (e.key === "End") move(100);
        }}
        style={{ backgroundPosition: pan + "% 53%" }}
      />
      <div className="pan-controls" dir="ltr">
        <button
          disabled={pan === 0}
          aria-label={ur ? "بائیں" : "Look left"}
          onClick={() => move(pan - 25)}
        >
          <ArrowLeft />
        </button>
        <span>
          <i style={{ left: pan * 0.85 + "%" }} />
        </span>
        <button
          disabled={pan === 100}
          aria-label={ur ? "دائیں" : "Look right"}
          onClick={() => move(pan + 25)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
