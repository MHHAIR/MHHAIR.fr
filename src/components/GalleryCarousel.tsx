"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

export type GalleryImage = { id: number | string; url: string; alt: string; width: number; height: number };

/**
 * The home carousel. A click (or Enter) on a photo opens it whole, uncropped, over the page;
 * the arrows and the keyboard move to the next one, Escape or a click outside closes it.
 */
export function GalleryCarousel({ images }: { images: GalleryImage[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  // Mouse drag: the strip is grabbed and pulled left or right. Touch screens already scroll natively.
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [grabbing, setGrabbing] = useState(false);

  function onPointerDown(event: React.PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 || !strip.current) return;
    drag.current = { x: event.clientX, left: strip.current.scrollLeft, moved: false };
  }
  function onPointerMove(event: React.PointerEvent<HTMLUListElement>) {
    const state = drag.current;
    if (!state || !strip.current) return;
    const distance = event.clientX - state.x;
    // A few pixels of tolerance, so a click with a slightly shaky hand still opens the photo.
    if (!state.moved && Math.abs(distance) < 6) return;
    if (!state.moved) {
      state.moved = true;
      strip.current.setPointerCapture(event.pointerId);
      setGrabbing(true);
    }
    strip.current.scrollLeft = state.left - distance;
  }
  function onPointerEnd() {
    if (drag.current?.moved) setGrabbing(false);
    // Kept until the click that follows the release, which must not open a photo.
    setTimeout(() => (drag.current = null), 0);
  }

  const move = useCallback(
    (step: number) => setOpen((current) => (current === null ? current : (current + step + images.length) % images.length)),
    [images.length],
  );

  // The native dialog gives the focus trap and Escape for free.
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open !== null && !element.open) element.showModal();
    if (open === null && element.open) element.close();
  }, [open]);

  useEffect(() => {
    if (open === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, move]);

  const current = open === null ? null : images[open];
  const arrow =
    "absolute top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-canvas text-ink shadow-md hover:bg-surface";

  return (
    <>
      <ul
        ref={strip}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDragStart={(event) => event.preventDefault()}
        // The snap is released while the strip is held, otherwise it fights the hand.
        className={`mt-12 flex gap-4 overflow-x-auto px-5 pb-4 select-none md:px-8 [scrollbar-width:thin] ${grabbing ? "cursor-grabbing" : "cursor-grab snap-x snap-mandatory"}`}
        aria-label="Photos de réalisations, faites défiler horizontalement"
      >
        {images.map((image, index) => (
          <li key={image.id} className="zoom-hover relative aspect-[3/4] w-[70vw] shrink-0 snap-start sm:w-[42vw] lg:w-[23rem]">
            <button
              type="button"
              onClick={(event) => {
                if (drag.current?.moved) return;
                opener.current = event.currentTarget;
                setOpen(index);
              }}
              aria-label={`Agrandir la photo : ${image.alt}`}
              className={`zoom-frame relative block h-full w-full rounded-[var(--radius)] bg-surface ${grabbing ? "cursor-grabbing" : "cursor-zoom-in"}`}
            >
              <Image src={image.url} alt={image.alt} fill sizes="(min-width: 1024px) 370px, 70vw" draggable={false} className="object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label="Photo agrandie"
        onClose={() => {
          setOpen(null);
          // Back to the thumbnail that was opened, so keyboard users keep their place.
          opener.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(null);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/85"
      >
        {current && (
          <div
            className="flex h-full w-full items-center justify-center p-4 md:p-10"
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpen(null);
            }}
          >
            <figure className="flex max-h-full max-w-full flex-col items-center">
              <Image
                key={current.id}
                src={current.url}
                alt={current.alt}
                width={current.width}
                height={current.height}
                sizes="100vw"
                className="h-auto max-h-[82dvh] w-auto max-w-full rounded-[var(--radius)] object-contain"
              />
              <figcaption className="mt-3 max-w-2xl text-center text-sm text-white/80">
                {current.alt} <span className="text-white/50">· {open! + 1} / {images.length}</span>
              </figcaption>
            </figure>

            <button type="button" onClick={() => setOpen(null)} aria-label="Fermer" className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-ink shadow-md hover:bg-surface md:right-8 md:top-8">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => move(-1)} aria-label="Photo précédente" className={`${arrow} left-3 md:left-8`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button type="button" onClick={() => move(1)} aria-label="Photo suivante" className={`${arrow} right-3 md:right-8`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
