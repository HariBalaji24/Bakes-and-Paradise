import Image from "next/image";
import { cn } from "@/lib/utils";

/** Product photo with a graceful fallback. SVG placeholders skip the optimiser. */
export function ProductImage({
  src,
  alt,
  className,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw",
  priority,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const url = src || "/images/birthday-cakes.svg";
  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={url.endsWith(".svg")}
      className={cn("object-cover", className)}
    />
  );
}
