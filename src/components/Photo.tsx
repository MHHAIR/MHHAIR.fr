import Image from "next/image";
import type { Media } from "@/payload-types";

/** A cover photo filling its (positioned) parent. Renders nothing when the image is missing. */
export function Photo({
  media,
  sizes,
  priority = false,
  className = "",
}: {
  media: number | Media | null | undefined;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!media || typeof media !== "object" || !media.url) return null;
  return (
    <Image
      src={media.url}
      alt={media.alt || ""}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}
