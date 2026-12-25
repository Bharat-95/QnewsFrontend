"use client";
import { useState } from "react";

// Round staff photo; shows their initials when there is no photo or it fails to load.
export default function StaffAvatar({ photo, name = "", size = 40, className = "" }) {
  const [failed, setFailed] = useState(false);
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "Q";
  const style = { width: size, height: size, minWidth: size };

  if (photo && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt={name}
        style={style}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`rounded-full object-cover border border-orange-300 ${className}`}
      />
    );
  }
  return (
    <span
      style={{ ...style, fontSize: Math.max(10, size * 0.38) }}
      className={`rounded-full bg-orange-500 text-white font-semibold inline-flex items-center justify-center ${className}`}
      aria-label={name}
    >
      {initials}
    </span>
  );
}
