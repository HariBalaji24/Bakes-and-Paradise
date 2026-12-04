"use client";

import { useMemo } from "react";
import { Player } from "@remotion/player";
import { CakeReel, REEL_FPS, REEL_SIZE, reelDuration, type CakeReelProps } from "@/remotion/cake-reel";

/** Looping, muted Remotion reel of a product's photos. Load with next/dynamic (ssr: false). */
export default function ProductReel({ className, name, tagline, price, cta, brand, images, theme }: CakeReelProps & { className?: string }) {
  const inputProps = useMemo(() => ({ name, tagline, price, cta, brand, images, theme }), [name, tagline, price, cta, brand, images, theme]);
  return (
    <Player
      component={CakeReel}
      inputProps={inputProps}
      durationInFrames={reelDuration(images.length)}
      fps={REEL_FPS}
      compositionWidth={REEL_SIZE.square.width}
      compositionHeight={REEL_SIZE.square.height}
      autoPlay
      loop
      controls
      showVolumeControls={false}
      acknowledgeRemotionLicense
      className={className}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
