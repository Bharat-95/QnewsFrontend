"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FaFacebookF, FaHeart, FaLinkedinIn, FaRegHeart, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { FiCalendar, FiCheck, FiChevronRight, FiClock, FiCopy, FiEdit2, FiMail, FiMessageCircle, FiShare2, FiTrash2 } from "react-icons/fi";
import { useLanguage } from "../../../context/languagecontext";
import StaffAvatar from "@/components/StaffAvatar";
import Speak from "@/components/Speak";
import PostViewCount from "../../../components/pagecount";
import NewsImage from "@/components/news/NewsImage";
import NewsCard from "@/components/news/NewsCard";
import TrendingList from "@/components/news/TrendingList";
import { CATEGORIES, districtByValue, formatDate, formatTime, headline, timeAgo } from "@/lib/site";

// Thin bar at the top showing how far the reader has scrolled.
function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="fixed inset-x-0 top-[var(--header-h)] z-30 h-0.5 bg-transparent">
      <div className="h-full bg-gradient-to-r from-brand-400 to-brand-700 transition-[width] duration-150" style={{ width: `${progress}%` }} />
    </div>
  );
}

function AdSlot() {
  const ref = useRef(null);
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* ad blocker or not loaded yet */
    }
  }, []);
  return (
    <div className="my-8 overflow-hidden rounded-2xl">
      <ins
        ref={ref}
        className="adsbygoogle block"
        data-ad-client="ca-pub-5147970592590624"
        data-ad-slot="7547677944"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

const NewsPost = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { newsId } = useParams();
  const { language, setLanguage, translations: t } = useLanguage();
  const te = language === "te";
  const [newsData, setNewsData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [replyInput, setReplyInput] = useState({});
  const [showReplyInput, setShowReplyInput] = useState({});
  const [relatedNews, setRelatedNews] = useState([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedHeadline, setEditedHeadline] = useState("");
  const [editedContent, setEditedContent] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const commentsRef = useRef(null);

  useEffect(() => {
    const role = localStorage.getItem("role");
    setIsAdmin(["admin", "superadmin"].includes((role || "").toLowerCase()));
    setUserEmail(localStorage.getItem("email") || "");
  }, []);

  // A link with ?language= sets the reading language; otherwise keep the reader's choice.
  useEffect(() => {
    const lang = searchParams.get("language");
    if (lang === "te" || lang === "en") setLanguage(lang);
  }, [searchParams, setLanguage]);

  useEffect(() => {
    if (!newsId) return;
    const email = localStorage.getItem("email");
    setNewsData(null);
    setNotFound(false);
    axios
      .get(`/api/newsEn/${newsId}`, { params: { userEmail: email } })
      .then((res) => {
        const data = res.data.data;
        setNewsData(data);
        setLikes(data.likes || 0);
        setComments(data.comments || []);
        setHasLiked(Array.isArray(data.likedBy) && data.likedBy.includes(email));
        if (data.category) {
          axios
            .get(`/api/newsEn/${newsId}/related`)
            .then((response) => setRelatedNews(response.data.data || []))
            .catch(() => {});
        }
      })
      .catch(() => setNotFound(true));
  }, [newsId]);

  const shareUrl = () => `${window.location.origin}/news/${newsData.newsId}?language=${te ? "te" : "en"}`;
  const title = newsData ? headline(newsData, language) : "";

  const handleShare = async (platform) => {
    const url = shareUrl();
    const enc = encodeURIComponent;
    const targets = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
      twitter: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
      whatsapp: `https://wa.me/?text=${enc(`${title}\n\n${url}`)}`,
    };
    if (platform === "email") {
      window.location.href = `mailto:?subject=${enc(title)}&body=${enc(`${title}\n\n${url}`)}`;
    } else if (platform === "copy") {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        alert(url);
      }
    } else if (targets[platform]) {
      window.open(targets[platform], "_blank", "noopener,noreferrer");
    }
    setShareOpen(false);
  };

  // Phones get the system share sheet; desktops get the menu.
  const onShareClick = async () => {
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url: shareUrl() });
        return;
      } catch {
        /* cancelled */
      }
    }
    setShareOpen((v) => !v);
  };

  const handleLike = () => {
    const email = localStorage.getItem("email");
    if (!email) return alert(te ? "లైక్ చేయడానికి లాగిన్ అవ్వండి." : "Please log in to like the post.");
    const endpoint = hasLiked ? `/api/newsEn/${newsId}/unlike` : `/api/newsEn/${newsId}/like`;
    // Update instantly; undo if the server refuses.
    setLikes((n) => (hasLiked ? n - 1 : n + 1));
    setHasLiked(!hasLiked);
    axios.put(endpoint, { userEmail: email, newsId }).catch(() => {
      setLikes((n) => (hasLiked ? n + 1 : n - 1));
      setHasLiked(hasLiked);
    });
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this news post?")) return;
    try {
      const res = await fetch(`/api/newsEn/${newsId}`, { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
      alert("News deleted successfully!");
      router.push("/");
    } catch (err) {
      console.error("Failed to delete news:", err);
      alert("Failed to delete. Please try again.");
    }
  };

  const reloadComments = () =>
    axios
      .get(`/api/newsEn/${newsId}`, { params: { t: Date.now() } })
      .then((response) => setComments(response.data.data?.comments || []))
      .catch(() => {});

  const handleCommentSubmit = () => {
    const email = localStorage.getItem("email");
    if (!email) return alert(te ? "కామెంట్ చేయడానికి లాగిన్ అవ్వండి." : "Please log in to comment.");
    if (newComment.trim() === "") return;
    axios
      .put(`/api/newsEn/${newsId}/comment`, {
        userEmail: email,
        firstName: localStorage.getItem("firstName") || "Anonymous",
        lastName: localStorage.getItem("lastName") || "",
        comment: newComment,
      })
      .then((res) => {
        setNewComment("");
        if (res.data?.comment) setComments((prev) => [...prev, res.data.comment]);
        else reloadComments();
      })
      .catch((error) => console.log("Error adding comment:", error));
  };

  const handleReply = (commentId) => {
    const replyText = replyInput[commentId];
    const email = localStorage.getItem("email");
    if (!email) return alert(te ? "రిప్లై చేయడానికి లాగిన్ అవ్వండి." : "Please log in to reply.");
    if (!replyText || replyText.trim() === "") return;
    axios
      .put(`/api/newsEn/${newsId}/reply`, {
        commentId,
        userEmail: email,
        firstName: localStorage.getItem("firstName") || "Anonymous",
        lastName: localStorage.getItem("lastName") || "",
        reply: replyText,
      })
      .then((res) => {
        setComments((prev) =>
          prev.map((c) => (c.commentId === commentId ? { ...c, replies: [...(c.replies || []), res.data.reply] } : c))
        );
        setReplyInput((prev) => ({ ...prev, [commentId]: "" }));
        setShowReplyInput((prev) => ({ ...prev, [commentId]: false }));
      })
      .catch((error) => console.log("Error replying to comment:", error));
  };

  const handleCommentLike = (commentId) => {
    const email = localStorage.getItem("email");
    if (!email) return alert(te ? "లాగిన్ అవ్వండి." : "Please log in to like comments.");
    const comment = comments.find((c) => c.commentId === commentId);
    const liked = comment?.likedBy?.includes(email);
    axios
      .put(`/api/newsEn/${newsId}/comment/${liked ? "unlike" : "like"}`, { commentId, userEmail: email })
      .then(() =>
        setComments((prev) =>
          prev.map((c) =>
            c.commentId === commentId
              ? {
                  ...c,
                  likes: (c.likes || 0) + (liked ? -1 : 1),
                  likedBy: liked ? (c.likedBy || []).filter((e) => e !== email) : [...(c.likedBy || []), email],
                }
              : c
          )
        )
      )
      .catch((error) => console.log("Error liking comment:", error));
  };

  const handleEditToggle = () => {
    setEditedHeadline(te ? newsData.headlineTe : newsData.headlineEn);
    setEditedContent(te ? newsData.newsTe : newsData.newsEn);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!isAdmin) return;
    const payload = te ? { headlineTe: editedHeadline, newsTe: editedContent } : { headlineEn: editedHeadline, newsEn: editedContent };
    try {
      const res = await fetch(`/api/newsEn/${newsData.newsId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(String(res.status));
      setNewsData((prev) => ({ ...prev, ...payload }));
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to update news:", err);
      alert("Failed to update.");
    }
  };

  const openComments = () => {
    setShowComments(true);
    setTimeout(() => commentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  if (notFound) {
    return (
      <div className="container-q py-20 text-center">
        <p className="font-display text-5xl font-extrabold text-brand-200">404</p>
        <p className="mt-3 text-lg font-semibold">{te ? "ఈ వార్త అందుబాటులో లేదు" : "This story is no longer available"}</p>
        <p className="mt-1 text-sm text-ink-muted">{te ? "వార్తలు 7 రోజుల తర్వాత తొలగించబడతాయి." : "News is kept for 7 days."}</p>
        <Link href="/" className="btn-primary mt-6">{te ? "హోమ్‌కి వెళ్ళండి" : "Back to home"}</Link>
      </div>
    );
  }

  if (!newsData) {
    return (
      <div className="container-q max-w-4xl py-8">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton mt-4 h-10 w-full" />
        <div className="skeleton mt-2 h-10 w-3/4" />
        <div className="skeleton mt-6 aspect-[16/9] w-full rounded-2xl" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="skeleton h-4 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const category = CATEGORIES.find((c) => c.value === newsData.category);
  const district = !category ? districtByValue(newsData.category) : null;
  const categoryLabel = category ? t[category.labelKey] : district ? t[district.key] || district.value : newsData.category;
  const categoryHref = category ? category.path : district ? `/districts/${encodeURIComponent(district.value)}` : null;
  const reporter = newsData.reporter;
  const reporterName = (te && reporter?.nameTe) || reporter?.nameEn || newsData.employeeId;
  const reporterPlace = reporter?.area || (reporter?.district && (t[reporter.district] || reporter.district));
  const body = te ? newsData.newsTe : newsData.newsEn;
  const words = String(body || "").replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.round(words / 200));

  const shareItems = [
    { key: "whatsapp", label: t.whatsapp || "WhatsApp", Icon: FaWhatsapp, color: "text-[#25d366]" },
    { key: "facebook", label: t.facebook || "Facebook", Icon: FaFacebookF, color: "text-[#1877f2]" },
    { key: "twitter", label: t.twitter || "X", Icon: FaXTwitter, color: "text-ink" },
    { key: "linkedin", label: t.linkedin || "LinkedIn", Icon: FaLinkedinIn, color: "text-[#0a66c2]" },
    { key: "email", label: t.email || "Email", Icon: FiMail, color: "text-ink-soft" },
    { key: "copy", label: copied ? (te ? "కాపీ అయింది" : "Copied") : t.copy || "Copy link", Icon: copied ? FiCheck : FiCopy, color: "text-ink-soft" },
  ];

  return (
    <>
      <ReadingProgress />
      <div className="container-q py-6 sm:py-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <article className="min-w-0 animate-fade-up">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1.5 text-sm text-ink-muted">
              <Link href="/" className="hover:text-brand-700">{t.home}</Link>
              {categoryLabel && (
                <>
                  <FiChevronRight />
                  {categoryHref ? (
                    <Link href={categoryHref} className="chip hover:bg-brand-100">{categoryLabel}</Link>
                  ) : (
                    <span className="chip">{categoryLabel}</span>
                  )}
                </>
              )}
            </nav>

            {isEditing ? (
              <input value={editedHeadline} onChange={(e) => setEditedHeadline(e.target.value)} className="input-q mt-4 text-xl font-semibold" />
            ) : (
              <h1 className="headline mt-4 text-[1.75rem] !font-bold leading-tight sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15]">{title}</h1>
            )}

            {/* Byline */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-ink-line pb-5">
              <div className="flex items-center gap-3">
                <StaffAvatar photo={reporter?.photo} name={reporter?.nameEn || newsData.employeeId || "Q"} size={46} />
                <div className="leading-tight">
                  <p className="font-semibold text-ink">
                    {reporterName}
                    {reporterPlace && <span className="font-normal text-ink-muted">, {reporterPlace}</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1"><FiCalendar /> {formatDate(newsData.createdAt)} · {formatTime(newsData.createdAt)}</span>
                    <span className="inline-flex items-center gap-1"><FiClock /> {te ? `${readMinutes} ని. చదవడం` : `${readMinutes} min read`}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-sm text-ink-muted">
                <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-ink-line">
                  <PostViewCount postUrl={`/news/${newsData.newsId}`} />
                </span>
              </div>
            </div>

            {isAdmin && !isEditing && (
              <div className="mt-4 flex gap-2">
                <button onClick={handleEditToggle} className="btn-outline px-3 py-1.5 text-xs"><FiEdit2 /> Edit</button>
                <button onClick={handleDelete} className="btn px-3 py-1.5 text-xs text-red-600 ring-1 ring-red-200 hover:bg-red-50"><FiTrash2 /> Delete</button>
              </div>
            )}

            {/* Photo */}
            <figure className="relative mt-6 aspect-[16/10] overflow-hidden rounded-2xl bg-ink/5 shadow-card sm:aspect-[16/9]">
              <NewsImage src={newsData.image} alt={title} priority sizes="(min-width:1024px) 860px, 100vw" />
            </figure>

            {/* Actions */}
            <div className="sticky top-[calc(var(--header-h)+8px)] z-20 mt-5 flex items-center justify-between gap-2 rounded-full bg-white/90 p-1.5 shadow-card ring-1 ring-ink-line backdrop-blur">
              <div className="flex items-center gap-1">
                <button onClick={handleLike} className={`btn px-3.5 py-2 ${hasLiked ? "bg-red-50 text-red-600" : "text-ink-soft hover:bg-ink/5"}`} aria-pressed={hasLiked}>
                  {hasLiked ? <FaHeart /> : <FaRegHeart />}
                  <span>{likes}</span>
                </button>
                <button onClick={openComments} className="btn-ghost px-3.5 py-2">
                  <FiMessageCircle />
                  <span>{comments.length}</span>
                </button>
                <span className="px-1">
                  <Speak newsText={body} language={te ? "te-IN" : "en-IN"} />
                </span>
              </div>
              <div className="relative">
                <button onClick={onShareClick} className="btn-primary px-4 py-2">
                  <FiShare2 /> <span className="hidden sm:inline">{te ? "షేర్" : "Share"}</span>
                </button>
                {shareOpen && (
                  <div className="absolute right-0 top-full z-30 mt-2 w-56 animate-fade-up rounded-2xl bg-white p-2 shadow-lift ring-1 ring-ink-line">
                    {shareItems.map(({ key, label, Icon, color }) => (
                      <button key={key} onClick={() => handleShare(key)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-ink-soft hover:bg-brand-50">
                        <Icon className={color} /> {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Body */}
            {isEditing ? (
              <div className="mt-6">
                <textarea value={editedContent} onChange={(e) => setEditedContent(e.target.value)} rows={14} className="input-q font-mono text-sm" />
                <div className="mt-3 flex gap-2">
                  <button onClick={handleSaveEdit} className="btn-primary">Save</button>
                  <button onClick={() => setIsEditing(false)} className="btn-outline">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="article-body mt-8" dangerouslySetInnerHTML={{ __html: body }} />
            )}

            {/* Reporter card */}
            {reporter && (
              <div className="card mt-10 flex items-center gap-4 p-5">
                <StaffAvatar photo={reporter.photo} name={reporter.nameEn} size={64} />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">{te ? "రిపోర్టర్" : "Reported by"}</p>
                  <p className="mt-0.5 text-lg font-semibold text-ink">{reporterName}</p>
                  <p className="text-sm text-ink-muted">{[reporter.designation, reporterPlace].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
            )}

            <AdSlot />

            {/* Comments */}
            <section ref={commentsRef} className="scroll-mt-[calc(var(--header-h)+80px)]">
              <button onClick={() => setShowComments((v) => !v)} className="flex w-full items-center justify-between rounded-2xl bg-white px-5 py-4 text-left shadow-card ring-1 ring-ink-line">
                <span className="flex items-center gap-2 font-display text-lg font-bold">
                  <FiMessageCircle className="text-brand-600" />
                  {te ? "కామెంట్లు" : "Comments"} <span className="text-ink-muted">({comments.length})</span>
                </span>
                <FiChevronRight className={`transition-transform ${showComments ? "rotate-90" : ""}`} />
              </button>
              {showComments && (
                <div className="mt-3 space-y-4 animate-fade-up">
                  <div className="card p-4">
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      rows={3}
                      placeholder={userEmail ? (te ? "మీ అభిప్రాయం రాయండి…" : "Share your thoughts…") : te ? "కామెంట్ చేయడానికి లాగిన్ అవ్వండి" : "Log in to join the conversation"}
                      className="input-q resize-none"
                    />
                    <div className="mt-2 flex justify-end">
                      <button onClick={handleCommentSubmit} disabled={!newComment.trim()} className="btn-primary">
                        {te ? "పోస్ట్ చేయండి" : "Post comment"}
                      </button>
                    </div>
                  </div>
                  {comments.length === 0 && <p className="px-1 text-sm text-ink-muted">{te ? "మొదటి కామెంట్ మీదే కావచ్చు." : "Be the first to comment."}</p>}
                  {comments.map((comment, index) => {
                    const name = `${comment?.firstName || "Anonymous"} ${comment?.lastName || ""}`.trim();
                    const liked = comment?.likedBy?.includes(userEmail);
                    return (
                      <div key={comment?.commentId || index} className="card p-4">
                        <div className="flex items-start gap-3">
                          <StaffAvatar name={name} size={36} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold">
                                {name} <span className="ml-1 font-normal text-ink-muted">{comment?.createdAt ? timeAgo(comment.createdAt, language) : ""}</span>
                              </p>
                              <button onClick={() => handleCommentLike(comment.commentId)} className={`flex items-center gap-1 text-xs ${liked ? "text-red-600" : "text-ink-muted hover:text-red-600"}`}>
                                {liked ? <FaHeart /> : <FaRegHeart />} {comment?.likes || 0}
                              </button>
                            </div>
                            <p className="mt-1 whitespace-pre-line text-[15px] text-ink-soft">{comment?.comment}</p>
                            {comment?.replies?.length > 0 && (
                              <div className="mt-3 space-y-3 border-l-2 border-brand-100 pl-4">
                                {comment.replies.map((reply, i) => (
                                  <div key={reply.replyId || i}>
                                    <p className="text-sm font-semibold">
                                      {`${reply.firstName || "Anonymous"} ${reply.lastName || ""}`.trim()}{" "}
                                      <span className="ml-1 font-normal text-ink-muted">{timeAgo(reply.createdAt, language)}</span>
                                    </p>
                                    <p className="text-[15px] text-ink-soft">{reply.reply}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                            {showReplyInput[comment?.commentId] && (
                              <div className="mt-3">
                                <textarea
                                  value={replyInput[comment.commentId] || ""}
                                  onChange={(e) => setReplyInput((prev) => ({ ...prev, [comment.commentId]: e.target.value }))}
                                  rows={2}
                                  className="input-q resize-none"
                                />
                                <button onClick={() => handleReply(comment.commentId)} className="btn-primary mt-2 px-3 py-1.5 text-xs">
                                  {te ? "రిప్లై" : "Reply"}
                                </button>
                              </div>
                            )}
                            <button
                              onClick={() => setShowReplyInput((prev) => ({ ...prev, [comment.commentId]: !prev[comment.commentId] }))}
                              className="mt-2 text-xs font-semibold text-brand-700 hover:underline"
                            >
                              {showReplyInput[comment?.commentId] ? (te ? "రద్దు" : "Cancel") : te ? "రిప్లై" : "Reply"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Related (all screens) */}
            {relatedNews.length > 0 && (
              <section className="mt-12">
                <h2 className="mb-4 flex items-center gap-3 font-display text-xl font-bold">
                  <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-brand-400 to-brand-700" />
                  <span className="headline !font-bold">{t.related || (te ? "సంబంధిత వార్తలు" : "Related News")}</span>
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {relatedNews.slice(0, 4).map((item) => (
                    <NewsCard key={item.newsId} news={item} />
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="hidden lg:block">
            <div className="sticky top-[calc(var(--header-h)+16px)] space-y-6">
              <TrendingList excludeId={newsData.newsId} />
            </div>
          </aside>
        </div>
      </div>
    </>
  );
};

export default NewsPost;
