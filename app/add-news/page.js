"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Editor, EditorState, RichUtils } from "draft-js";
import "draft-js/dist/Draft.css";
import { stateToHTML } from "draft-js-export-html";
import { FiCheckCircle, FiImage, FiUploadCloud } from "react-icons/fi";
import { useLanguage } from "../../context/languagecontext";
import { uploadFile } from "@/lib/client/storageUpload";
import StaffAvatar from "@/components/StaffAvatar";
import { CATEGORIES, DISTRICTS, EXTRA_CATEGORIES } from "@/lib/site";

const DISTRICT_OPTION = "__district__";

function RichEditor({ label, state, onChange, placeholder }) {
  const style = (s) => onChange(RichUtils.toggleInlineStyle(state, s));
  const current = state.getCurrentInlineStyle();
  return (
    <div>
      <label className="label-q">{label}</label>
      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-ink-line focus-within:ring-2 focus-within:ring-brand-500">
        <div className="flex gap-1 border-b border-ink-line bg-paper px-2 py-1.5">
          {[
            ["BOLD", "B", "font-bold"],
            ["ITALIC", "I", "italic"],
            ["UNDERLINE", "U", "underline"],
          ].map(([s, text, cls]) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                style(s);
              }}
              className={`h-8 w-8 rounded-lg text-sm ${cls} ${current.has(s) ? "bg-brand-100 text-brand-700" : "text-ink-soft hover:bg-ink/5"}`}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="min-h-[260px] px-4 py-3 text-[15px] leading-7">
          <Editor editorState={state} onChange={onChange} placeholder={placeholder} />
        </div>
      </div>
    </div>
  );
}

const Page = () => {
  const router = useRouter();
  const { translations: t } = useLanguage();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [headlineEn, setHeadlineEn] = useState("");
  const [headlineTe, setHeadlineTe] = useState("");
  const [newsEn, setNewsEn] = useState(() => EditorState.createEmpty());
  const [newsTe, setNewsTe] = useState(() => EditorState.createEmpty());
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [staffId, setStaffId] = useState("");
  const [staffList, setStaffList] = useState([]);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const role = localStorage.getItem("role");
    const token = localStorage.getItem("token");
    if (token && ["Employee", "Admin", "SuperAdmin"].includes(role)) setIsAuthorized(true);
    else router.push("/unauthorized");
  }, [router]);

  useEffect(() => {
    if (!isAuthorized) return;
    fetch("/api/staff?active=1")
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((json) => setStaffList(json.data || []))
      .catch(() => setStaffList([]));
  }, [isAuthorized]);

  const preview = useMemo(() => (image ? URL.createObjectURL(image) : ""), [image]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  if (!isAuthorized) return null;

  const selectedStaff = staffList.find((m) => m.staffId === staffId);
  // Category options carry the stored (English) value; labels follow the screen language.
  const categoryOptions = [
    ...CATEGORIES.map((c) => ({ value: c.value, label: t[c.labelKey] })),
    ...EXTRA_CATEGORIES.map((c) => ({ value: c.value, label: t[c.labelKey] })),
    { value: "Home", label: t.home },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    const finalCategory = category === DISTRICT_OPTION ? district : category;
    if (!finalCategory) return setMessage({ type: "error", text: t.selectcategory || "Select a category" });
    if (!staffId) return setMessage({ type: "error", text: t.selectstaff || "Select a reporter" });
    if (!image) return setMessage({ type: "error", text: t.image || "Add a photo" });

    setLoading(true);
    try {
      const imageUrl = await uploadFile(image, { folder: "news-images" });
      const formData = new FormData();
      formData.append("headlineEn", headlineEn);
      formData.append("headlineTe", headlineTe);
      formData.append("newsEn", stateToHTML(newsEn.getCurrentContent()));
      formData.append("newsTe", stateToHTML(newsTe.getCurrentContent()));
      formData.append("category", finalCategory);
      formData.append("staffId", staffId);
      formData.append("image", imageUrl);

      const response = await fetch("/api/newsEn", { method: "POST", body: formData });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Failed to add news.");

      setMessage({ type: "ok", text: "News added. It will appear once an admin approves it." });
      setHeadlineEn("");
      setHeadlineTe("");
      setNewsEn(EditorState.createEmpty());
      setNewsTe(EditorState.createEmpty());
      setCategory("");
      setDistrict("");
      setImage(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Failed to add news." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-q max-w-4xl py-8 sm:py-12">
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-brand-600">Newsroom</p>
      <h1 className="headline mt-1 text-3xl !font-bold">{t.addnews}</h1>

      {message && (
        <div
          className={`mt-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
            message.type === "ok" ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-red-200"
          }`}
        >
          {message.type === "ok" && <FiCheckCircle />} {message.text}
        </div>
      )}

      <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
        <div className="card space-y-5 p-5 sm:p-6">
          <div>
            <label className="label-q">{t.headlineEn}</label>
            <input type="text" placeholder={t.headlineEn} value={headlineEn} className="input-q" onChange={(e) => setHeadlineEn(e.target.value)} required />
          </div>
          <div>
            <label className="label-q">{t.headlineTe}</label>
            <input type="text" placeholder={t.headlineTe} value={headlineTe} className="input-q font-te" onChange={(e) => setHeadlineTe(e.target.value)} required />
          </div>
          <RichEditor label={t.newsEn} state={newsEn} onChange={setNewsEn} placeholder={t.newsEn} />
          <RichEditor label={t.newsTe} state={newsTe} onChange={setNewsTe} placeholder={t.newsTe} />
        </div>

        <div className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <label className="label-q">{t.category}</label>
            <select className="input-q" value={category} onChange={(e) => setCategory(e.target.value)} required>
              <option value="">{t.selectcategory}</option>
              {categoryOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
              <option value={DISTRICT_OPTION}>{t.districts}</option>
            </select>
          </div>
          {category === DISTRICT_OPTION && (
            <div>
              <label className="label-q">{t.districts}</label>
              <select className="input-q" value={district} onChange={(e) => setDistrict(e.target.value)} required>
                <option value="">{t.selectdistrict}</option>
                {DISTRICTS.map((d) => (
                  <option key={d.key} value={d.value}>
                    {t[d.key] || d.value}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="label-q">{t.selectstaff || "Reporter"}</label>
            {staffList.length === 0 ? (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
                {t.nostaffadd || "No staff added yet. An admin can add reporters on the Manage Staff page."}
              </p>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <select value={staffId} className="input-q sm:flex-1" onChange={(e) => setStaffId(e.target.value)} required>
                  <option value="">{t.selectstaff || "Select reporter"}</option>
                  {staffList.map((m) => (
                    <option key={m.staffId} value={m.staffId}>
                      {[m.nameEn, m.designation, m.area || (m.district && t[m.district])].filter(Boolean).join(" · ")}
                    </option>
                  ))}
                </select>
                {selectedStaff && (
                  <div className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2 ring-1 ring-ink-line">
                    <StaffAvatar photo={selectedStaff.photo} name={selectedStaff.nameEn} size={36} />
                    <div className="text-sm leading-tight">
                      <p className="font-semibold">{selectedStaff.nameEn}</p>
                      <p className="text-ink-muted">{[selectedStaff.area, selectedStaff.district && t[selectedStaff.district]].filter(Boolean).join(", ")}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="label-q">{t.image}</label>
            <label className="group flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-ink-line bg-paper p-4 text-center transition hover:border-brand-300 hover:bg-brand-50/40">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="max-h-72 rounded-xl object-contain" />
              ) : (
                <>
                  <FiUploadCloud className="text-3xl text-brand-500" />
                  <span className="text-sm font-semibold text-ink-soft">Click to choose a photo</span>
                  <span className="text-xs text-ink-muted">JPG, PNG or WebP · resized automatically</span>
                </>
              )}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(e) => setImage(e.target.files[0] || null)} />
              {preview && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                  <FiImage /> Change photo
                </span>
              )}
            </label>
          </div>
        </div>

        <button type="submit" className="btn-primary w-full py-3 text-base" disabled={loading}>
          {loading ? t.loading || "Saving…" : t.submit}
        </button>
      </form>
    </div>
  );
};

export default Page;

//added