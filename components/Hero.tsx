"use client";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  ArrowRight,
  House,
  Box,
  ImageIcon,
  MoveHorizontal,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
const Model = dynamic(() => import("./Model"), { ssr: false });

export function Hero({
  title,
  body,
  ur,
  asset,
}: {
  title: string;
  body: string;
  ur: boolean;
  asset?: string;
}) {
  const [model, setModel] = useState(false);
  const reduced = useReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced) return;
    let live = true;
    let cleanup: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
          ([{ gsap }, { ScrollTrigger }]) => {
            if (!live) return;
            gsap.registerPlugin(ScrollTrigger);
            const ctx = gsap.context(() => {
              gsap.utils
                .toArray<HTMLElement>(
                  ".process-preview > div, .directory-links a",
                )
                .forEach((el) => {
                  gsap.from(el, {
                    y: 24,
                    opacity: 0.55,
                    scrollTrigger: {
                      trigger: el,
                      start: "top 98%",
                      end: "top 75%",
                      scrub: true,
                    },
                  });
                });
            });
            cleanup = () => ctx.revert();
          },
        );
      },
      { rootMargin: "150px" },
    );
    const target = document.getElementById("intro");
    if (target) observer.observe(target);
    return () => {
      live = false;
      observer.disconnect();
      cleanup?.();
    };
  }, [reduced]);
  const lines = title
    .replace("Shaping Tomorrow.", "Shaping\nTomorrow.")
    .split("\n");
  const intro = ur ? "پہاڑی گھر" : "Hillside Villa";
  return (
    <section
      className={
        "hero" + (asset ? " custom" : "") + (model ? " blueprint" : "")
      }
      onPointerMove={(e) => {
        if (!scene.current || reduced || e.pointerType !== "mouse" || model)
          return;
        const box = scene.current.getBoundingClientRect();
        scene.current.style.setProperty(
          "--x",
          (ur ? box.right - e.clientX : e.clientX - box.left) + "px",
        );
        scene.current.style.setProperty("--y", e.clientY - box.top + "px");
      }}
    >
      <div className="scene" ref={scene}>
        <Image
          src={asset ? "/api/files/" + asset : "/hillside.webp"}
          alt={
            ur
              ? "تصوراتی پہاڑی گھر"
              : "Hillside villa at sunset, architectural concept"
          }
          fill
          priority
          unoptimized
        />
        {!asset && !model && (
          <>
            <div className="sunlight" />
            <div className="flock" aria-hidden="true">
              {[
                [0, 40, 14],
                [14, 26, 20],
                [25, 39, 12],
                [33, 10, 18],
                [42, 22, 15],
                [53, 37, 21],
                [66, 30, 14],
                [77, 47, 17],
                [90, 62, 12],
              ].map(([x, y, size], i) => (
                <svg
                  key={x}
                  viewBox="0 0 32 13"
                  style={{
                    left: x + "%",
                    top: y + "%",
                    width: size,
                    animationDelay: -i * 0.36 + "s",
                    rotate: ((i % 3) - 1) * 12 + "deg",
                  }}
                >
                  <path d="M0 2Q11 1 16 7Q23 0 32 1Q21 4 16 12Q11 5 0 2" />
                </svg>
              ))}
            </div>
          </>
        )}
      </div>
      {model && <Model />}
      <div className="story">
        <h1>
          {lines.map((line, i) => (
            <span key={i}>
              {line}
              {i === lines.length - 1 && (
                <a className="explore" href="#services">
                  {ur ? "خدمات دیکھیں" : "Explore Services"}
                  <ArrowRight />
                </a>
              )}
            </span>
          ))}
        </h1>
        <p>{body}</p>
      </div>
      <div className="previews">
        <div className="feature">
          <strong>
            <House size={19} strokeWidth={2.2} />
            {intro}
          </strong>
          <div>
            {ur ? "رہائشی ڈیزائن کا تصور" : "Residential design concept"}
          </div>
          <a href="#designs">{ur ? "تفصیل دیکھیں" : "View Details"}</a>
        </div>
        <a
          className="thumbnail"
          href="#interior"
          aria-label={ur ? "اندرونی منظر" : "Explore interior panorama"}
        >
          <Image src="/studies/nook.webp" fill unoptimized alt="" />
          <MoveHorizontal />
        </a>
        <button
          className="thumbnail"
          aria-label={
            model ? (ur ? "تصور" : "Concept") : ur ? "ساخت" : "Structure"
          }
          onClick={() => setModel(!model)}
        >
          <Image src="/villa.webp" fill unoptimized alt="" />
          {model ? <ImageIcon /> : <Box />}
        </button>
      </div>
    </section>
  );
}
