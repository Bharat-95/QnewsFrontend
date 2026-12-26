"use client";
import { useEffect, useState } from "react";
import { categoryNames, sortNewest } from "@/lib/site";

// Loads approved news from the public list API. `category` may be a category
// value ("Telangana") or a district; older stored names are included too.
// `initialData` (rendered on the server with the page) shows straight away;
// the list then refreshes in the browser as before.
export function useNews({ category, sort = "latest", limit = 20, refreshMs = 0, initialData } = {}) {
  const [state, setState] = useState(() =>
    Array.isArray(initialData) ? { data: initialData, loading: false, error: null } : { data: [], loading: true, error: null }
  );
  const hasInitial = Array.isArray(initialData);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ status: "Approved", sort, limit: String(limit) });
    if (category) params.set("category", categoryNames(category).join(","));

    const load = async () => {
      try {
        const res = await fetch(`/api/newsEn?${params}`);
        const json = await res.json();
        const list = Array.isArray(json?.data) ? json.data : [];
        if (!cancelled) setState({ data: sort === "latest" ? sortNewest(list) : list, loading: false, error: null });
      } catch (error) {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error }));
      }
    };
    if (!hasInitial) load();
    const timer = refreshMs ? setInterval(load, refreshMs) : null;
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [category, sort, limit, refreshMs, hasInitial]);

  return state;
}
