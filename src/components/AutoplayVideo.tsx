"use client";

import { useEffect, useRef } from "react";

/**
 * Plays when at least half of the video is on screen and pauses when it leaves.
 * Browsers only allow automatic playback without sound, so it starts muted;
 * the controls let the visitor turn the sound on.
 */
export function AutoplayVideo({ src, poster, className }: { src: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // Visitors who asked for less motion start the video themselves.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video ref={ref} controls muted loop playsInline preload="metadata" poster={poster} className={className}>
      <source src={src} />
      Votre navigateur ne peut pas lire cette vidéo.
    </video>
  );
}
