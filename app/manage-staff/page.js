"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../../context/languagecontext";
import { uploadFile } from "@/lib/client/storageUpload";
import { DISTRICT_KEYS } from "@/lib/client/districts";
import StaffAvatar from "@/components/StaffAvatar";

// Admin page for reporter/staff profiles shown as the byline on news.
const EMPTY = {
  nameEn: "",
  nameTe: "",
  designation: "",
  area: "",
  district: "",
  phone: "",
  photo: "",
  active: true,
};

const inputClass = "input-q";

export default function ManageStaffPage() {
  const router = useRouter();
  const { translations: t } = useLanguage();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = closed; otherwise the staff being added/edited
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const role = localStorage.getItem("role");
    const token = localStorage.getItem("token");
    if (token && ["Admin", "SuperAdmin"].includes(role)) setIsAuthorized(true);
    else router.push("/unauthorized");
  }, [router]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/staff");
      const json = await res.json();
      setStaff(res.ok ? json.data || [] : []);
    } catch (e) {
      console.error("Unable to load staff", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) load();
  }, [isAuthorized]);

  if (!isAuthorized) return null;

  const openForm = (member) => {
    setForm(member ? { ...EMPTY, ...member } : { ...EMPTY });
    choosePhoto(null);
    setError("");
  };
  const choosePhoto = (file) => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : "");
  };
  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      let photo = form.photo;
      if (photoFile) photo = await uploadFile(photoFile, { folder: "staff-photos" });
      const body = {
        nameEn: form.nameEn,
        nameTe: form.nameTe,
        designation: form.designation,
        area: form.area,
        district: form.district,
        phone: form.phone,
        photo,
        active: form.active,
      };
      const res = await fetch(form.staffId ? `/api/staff/${form.staffId}` : "/api/staff", {
        method: form.staffId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || "Could not save");
      setForm(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member) => {
    const res = await fetch(`/api/staff/${member.staffId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !member.active }),
    });
    if (res.ok) load();
  };

  const remove = async (member) => {
    if (!confirm(`${t.staffDeleteConfirm || "Delete"} ${member.nameEn}?`)) return;
    const res = await fetch(`/api/staff/${member.staffId}`, { method: "DELETE" });
    if (res.ok) load();
    else alert("Could not delete");
  };

  const districtLabel = (key) => (key ? t[key] || key : "");

  return (
    <div className="container-q py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">Newsroom</p>
          <h1 className="font-display text-3xl font-bold text-ink">{t.managestaff || "Manage Staff"}</h1>
        </div>
        <button
          onClick={() => openForm(null)}
          className="btn btn-primary"
        >
          + {t.addstaff || "Add Staff"}
        </button>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{[0,1,2].map((i)=>(<div key={i} className="card space-y-3 p-4"><div className="flex items-center gap-3"><div className="skeleton h-14 w-14 rounded-full" /><div className="flex-1 space-y-2"><div className="skeleton h-4 w-2/3 rounded" /><div className="skeleton h-3 w-1/2 rounded" /></div></div></div>))}</div>
      ) : staff.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 px-6 py-16 text-center"><span className="text-4xl">🧑‍💼</span><p className="text-sm text-ink-muted">{t.nostaff || "No staff yet. Add your first reporter."}</p></div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {staff.map((m) => (
            <div
              key={m.staffId}
              className={`card card-hover space-y-3 p-4 ${m.active ? "" : "opacity-60"}`}
            >
              <div className="flex items-center gap-3">
                <StaffAvatar photo={m.photo} name={m.nameEn} size={56} />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{m.nameEn}</div>
                  {m.nameTe && <div className="truncate text-sm text-ink-soft">{m.nameTe}</div>}
                  <div className="truncate text-sm text-ink-muted">
                    {[m.designation, m.area, districtLabel(m.district)].filter(Boolean).join(" · ")}
                  </div>
                </div>
              </div>
              {m.phone && <div className="text-sm text-ink-soft">📞 {m.phone}</div>}
              <div className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${m.active ? "bg-emerald-50 text-emerald-700" : "bg-ink/5 text-ink-muted"}`}>
                {m.active ? t.staffActive || "Active" : t.staffInactive || "Inactive (hidden when adding news)"}
              </div>
              <div className="flex flex-wrap gap-2 border-t border-ink-line pt-3">
                <button onClick={() => openForm(m)} className="btn btn-outline px-3 py-1.5 text-sm">
                  {t.edit || "Edit"}
                </button>
                <button onClick={() => toggleActive(m)} className="btn btn-ghost px-3 py-1.5 text-sm">
                  {m.active ? t.deactivate || "Deactivate" : t.activate || "Activate"}
                </button>
                <button onClick={() => remove(m)} className="btn ml-auto px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
                  {t.delete || "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => !saving && setForm(null)}>
          <form
            onSubmit={save}
            onClick={(e) => e.stopPropagation()}
            className="bg-white lg:w-[40%] w-[90%] max-h-[90vh] overflow-y-auto p-6 rounded-xl shadow-card space-y-3"
          >
            <h2 className="text-xl font-bold">
              {form.staffId ? t.editstaff || "Edit Staff" : t.addstaff || "Add Staff"}
            </h2>

            <div className="flex items-center gap-4">
              <StaffAvatar
                photo={photoPreview || form.photo}
                name={form.nameEn}
                size={72}
              />
              <div className="space-y-1">
                <label className="block font-semibold">{t.staffPhoto || "Photo"}</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => choosePhoto(e.target.files[0] || null)} />
                {(form.photo || photoFile) && (
                  <button
                    type="button"
                    className="text-sm text-red-600 underline"
                    onClick={() => {
                      choosePhoto(null);
                      setForm((f) => ({ ...f, photo: "" }));
                    }}
                  >
                    {t.removePhoto || "Remove photo"}
                  </button>
                )}
              </div>
            </div>

            <Field label={`${t.staffNameEn || "Name (English)"} *`}>
              <input className={inputClass} value={form.nameEn} onChange={set("nameEn")} maxLength={80} required />
            </Field>
            <Field label={t.staffNameTe || "Name (Telugu)"}>
              <input className={inputClass} value={form.nameTe} onChange={set("nameTe")} maxLength={80} />
            </Field>
            <Field label={t.designation || "Designation"}>
              <input
                className={inputClass}
                value={form.designation}
                onChange={set("designation")}
                maxLength={60}
                placeholder="Reporter, Staff Reporter, Editor..."
              />
            </Field>
            <Field label={t.staffArea || "Area"}>
              <input className={inputClass} value={form.area} onChange={set("area")} maxLength={80} placeholder="e.g. Hanumakonda" />
            </Field>
            <Field label={t.selectdistrict || "District"}>
              <select className={inputClass} value={form.district} onChange={set("district")}>
                <option value="">—</option>
                {DISTRICT_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t[key] || key}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.staffPhone || "Phone number"}>
              <input className={inputClass} value={form.phone} onChange={set("phone")} maxLength={20} inputMode="tel" />
            </Field>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.active} onChange={set("active")} />
              {t.staffActiveLabel || "Active (can be selected when adding news)"}
            </label>

            {error && <div className="text-red-600 text-sm">{error}</div>}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" disabled={saving} onClick={() => setForm(null)} className="btn btn-ghost">
                {t.cancel || "Cancel"}
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary disabled:opacity-60">
                {saving ? t.saving || "Saving..." : t.save || "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block font-semibold mb-1">{label}</label>
      {children}
    </div>
  );
}
