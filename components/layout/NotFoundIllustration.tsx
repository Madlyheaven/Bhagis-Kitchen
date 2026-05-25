
"use client";

import React from "react";

interface NotFoundIllustrationProps {
  videoSrc?: string;
}

export function NotFoundIllustration({ videoSrc = "/Lost.mp4" }: NotFoundIllustrationProps) {
  return (
    <div className="relative w-full max-w-[500px] mx-auto rounded-3xl overflow-hidden shadow-2xl bg-white/50 backdrop-blur-sm p-4">
      <video
        src={videoSrc}
        autoPlay
        muted
        playsInline
        className="w-full h-auto rounded-2xl"
      />
    </div>
  );
}
