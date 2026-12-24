"use client";
import Image from "next/image";
import { useState } from "react";
import { steps } from "@/copy";
import { Plus, Minus } from "lucide-react";
const pictures = [
  "studio",
  "estate",
  "model",
  "plans",
  "courtyard",
  "frame",
  "safety",
  "lounge",
];
export default function ProcessGallery({ ur }: { ur: boolean }) {
  const [active, select] = useState(0);
  return (
    <div className="stages">
      <figure>
        <Image
          key={active}
          src={"/studies/" + pictures[active] + ".webp"}
          alt=""
          width={762}
          height={506}
          className="h-full w-full"
          unoptimized
          priority
        />
        <figcaption>
          {ur ? "مرحلہ" : "Stage"} 0{active + 1} / 08
        </figcaption>
      </figure>
      <div>
        {steps.map(([en, u, description, translation], i) => (
          <div className="phase" key={en}>
            <h2>
              <button
                aria-expanded={active === i}
                aria-disabled={active === i}
                aria-controls={"phase-" + i}
                onClick={() => select(i)}
              >
                <span>0{i + 1}</span>
                {ur ? u : en}
                {active === i ? <Minus /> : <Plus />}
              </button>
            </h2>
            <p id={"phase-" + i} hidden={active !== i}>
              {ur ? translation : description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
