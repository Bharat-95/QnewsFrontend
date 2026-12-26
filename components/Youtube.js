"use client";
import { useEffect, useState } from "react";
import { FaPlay, FaYoutube } from "react-icons/fa6";
import { FiX } from "react-icons/fi";
import { useLanguage } from "../context/languagecontext";
import { timeAgo } from "@/lib/site";
import SectionHeader from "./news/SectionHeader";

// Latest Q News YouTube videos. Shows thumbnails only; the player loads when a
// video is opened, which keeps the home page fast.
export default function Youtube({ initialVideos }) {
  const { translations: t, language } = useLanguage();
  const [videos, setVideos] = useState(Array.isArray(initialVideos) ? initialVideos : null);
  const [playing, setPlaying] = useState(null);

  useEffect(() => {
    if (Array.isArray(initialVideos)) return undefined;
    let cancelled = false;
    fetch("/api/video")
      .then((res) => res.json())
      .then((json) => {
        const list = Array.isArray(json?.data) ? json.data : [];
        list.sort((a, b) => new Date(b.published || b.createdAt) - new Date(a.published || a.createdAt));
        if (!cancelled) setVideos(list.slice(0, 20));
      })
      .catch(() => !cancelled && setVideos([]));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const onKey = (e) => e.key === "Escape" && setPlaying(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [playing]);

  if (videos && videos.length === 0) return null;

  return (
    <section className="animate-fade-up">
      <SectionHeader
        title={`Q News ${t.videos || "Videos"}`}
        icon={<FaYoutube className="text-[#ff0000]" />}
        href="https://www.youtube.com/@TeenmaarMallannaOfficial"
        moreLabel={language === "te" ? "యూట్యూబ్" : "YouTube"}
      />
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scrollbar-hide sm:mx-0 sm:px-0">
        {(videos || Array.from({ length: 5 }, () => null)).map((video, i) =>
          video ? (
            <button
              key={video.videoId}
              type="button"
              onClick={() => setPlaying(video)}
              className="group card card-hover w-[72%] shrink-0 snap-start overflow-hidden text-left sm:w-[300px]"
            >
              <div className="relative aspect-video overflow-hidden bg-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={video.thumbnail || `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="img-zoom h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#ff0000] shadow-lift transition group-hover:scale-110">
                  <FaPlay className="ml-0.5" />
                </span>
              </div>
              <div className="p-3.5">
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink group-hover:text-brand-700">{video.title}</h3>
                <p className="mt-2 text-xs font-medium text-ink-muted">{timeAgo(video.published || video.createdAt, language)}</p>
              </div>
            </button>
          ) : (
            <div key={i} className="card w-[72%] shrink-0 overflow-hidden sm:w-[300px]">
              <div className="skeleton aspect-video rounded-none" />
              <div className="space-y-2 p-3.5">
                <div className="skeleton h-4 w-11/12" />
                <div className="skeleton h-3 w-16" />
              </div>
            </div>
          )
        )}
      </div>

      {playing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setPlaying(null)}>
          <div className="w-full max-w-4xl animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-start justify-between gap-4 text-white">
              <p className="line-clamp-2 font-semibold">{playing.title}</p>
              <button onClick={() => setPlaying(null)} className="shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/20" aria-label="Close video">
                <FiX />
              </button>
            </div>
            <div className="aspect-video overflow-hidden rounded-2xl bg-black shadow-lift">
              <iframe
                src={`https://www.youtube.com/embed/${playing.videoId}?autoplay=1&rel=0`}
                title={playing.title}
                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
