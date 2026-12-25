"use client";
import { useState } from "react";
import Image from "next/image";

// Article photo that fills its (relatively positioned) parent. Falls back to a
// branded placeholder when the photo is missing or fails to load.
export default function NewsImage({ src, alt = "", priority = false, className = "", sizes = "100vw" }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand-100 via-brand-50 to-white ${className}`}>
        <span className="font-display text-2xl font-extrabold tracking-tight text-brand-300">Q NEWS</span>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
