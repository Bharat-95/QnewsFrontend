"use client"
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation"; // Import useRouter hook
import Image from "next/image";

const PapersPage = () => {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter(); // Initialize router

  // Fetch papers data from API
  useEffect(() => {
    const fetchPapers = async () => {
      try {
        const response = await fetch("/api/paper"); // Replace with your actual API endpoint
        const data = await response.json();

        
        // Assuming papers have date, month, and year fields that are strings
        const sortedPapers = (data.data || [])
  .filter(p => p.date && p.month && p.year)
  .sort((a, b) => {
    const dateA = new Date(+a.year, +a.month - 1, +a.date); // Month is 0-indexed
    const dateB = new Date(+b.year, +b.month - 1, +b.date);
    return dateB.getTime() - dateA.getTime(); // Descending
  });

        setPapers(sortedPapers);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching papers:", error);
        setLoading(false);
      }
    };
    fetchPapers();
  }, []);

  // Handle paper click to navigate to a different page
  const handlePaperClick = (paperId) => {
    // Navigate to a different page with the selected paperId as a query parameter
    router.push(`/papers/${paperId}`);
  };

  const monthName = (m) => {
    const n = Number(m);
    return n >= 1 && n <= 12
      ? new Date(2000, n - 1, 1).toLocaleString("en-IN", { month: "short" })
      : m;
  };

  return (
    <div className="container-q py-8 sm:py-10">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">Q News</p>
        <h1 className="font-display text-3xl font-bold text-ink">E-Paper</h1>
        <p className="mt-1 text-sm text-ink-muted">Read the latest editions of Q News.</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="skeleton aspect-[3/4]" />
              <div className="p-4"><div className="skeleton h-4 w-2/3 rounded" /></div>
            </div>
          ))}
        </div>
      ) : papers.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 px-6 py-16 text-center">
          <span className="text-4xl">📰</span>
          <p className="text-lg font-semibold text-ink">No editions yet</p>
          <p className="text-sm text-ink-muted">New e-paper editions will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {papers.map((paper) => (
            <button
              type="button"
              key={paper.paperId}
              className="card card-hover group overflow-hidden text-left"
              onClick={() => handlePaperClick(paper.paperId)}
            >
              <div className="img-zoom relative aspect-[3/4] bg-ink/5">
                {paper.thumbnailUrl ? (
                  <Image
                    src={paper.thumbnailUrl}
                    alt={`E-paper ${paper.date} ${paper.month} ${paper.year}`}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-cover"
                    unoptimized={true}
                  />
                ) : null}
              </div>
              <div className="flex items-center justify-between p-4">
                <h3 className="font-semibold text-ink">
                  {paper.date} {monthName(paper.month)} {paper.year}
                </h3>
                <span className="text-sm font-medium text-brand-600">Read →</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default PapersPage;
