"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
type Photo = { id: string; title: string };
export default function Gallery({
  photos,
  ur,
}: {
  photos: Photo[];
  ur: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, pick] = useState(0);
  if (!photos.length) return null;
  const photo = (p: Photo) => (
    <Image
      unoptimized
      width={1200}
      height={800}
      src={"/api/files/" + p.id}
      alt={p.title}
    />
  );
  return (
    <div className="gallery">
      {photos.map((p, i) => (
        <button
          key={p.id}
          onClick={() => {
            pick(i);
            ref.current?.showModal();
          }}
        >
          {photo(p)}
        </button>
      ))}
      <dialog ref={ref} aria-label={ur ? "تصاویر" : "Gallery"}>
        <div className="actions">
          <button
            aria-label={ur ? "بند کریں" : "Close"}
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
          {photos.length > 1 && (
            <>
              <button
                aria-label={ur ? "پچھلی" : "Previous"}
                onClick={() =>
                  pick((index + photos.length - 1) % photos.length)
                }
              >
                <ChevronLeft />
              </button>
              <button
                aria-label={ur ? "اگلی" : "Next"}
                onClick={() => pick((index + 1) % photos.length)}
              >
                <ChevronRight />
              </button>
            </>
          )}
          <span aria-live="polite">
            {photos[index].title} · {index + 1}/{photos.length}
          </span>
        </div>
        {photo(photos[index])}
      </dialog>
    </div>
  );
}
