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

const inputClass = "w-full border bg-orange-50 border-orange-300 p-2 rounded-md";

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
    <div className="py-10 px-4 lg:px-20">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <h1 className="text-2xl font-bold underline">{t.managestaff || "Manage Staff"}</h1>
        <button
          onClick={() => openForm(null)}
          className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600"
        >
          + {t.addstaff || "Add Staff"}
        </button>
      </div>

      {loading ? (
        <div className="text-gray-600">{t.loading || "Loading..."}</div>
      ) : staff.length === 0 ? (
        <div className="text-gray-600">{t.nostaff || "No staff yet. Add your first reporter."}</div>
      ) : (
        <div className="grid lg:grid-cols-3 md:grid-cols-2 gap-6">
          {staff.map((m) => (
            <div
              key={m.staffId}
              className={`bg-orange-100 p-4 rounded-md shadow-md shadow-gray-400 space-y-3 ${m.active ? "" : "opacity-60"}`}
            >
              <div className="flex items-center gap-3">
                <StaffAvatar photo={m.photo} name={m.nameEn} size={56} />
                <div className="min-w-0">
                  <div className="font-bold truncate">{m.nameEn}</div>
                  {m.nameTe && <div className="text-sm truncate">{m.nameTe}</div>}
                  <div className="text-sm text-gray-700 truncate">
                    {[m.designation, m.area, districtLabel(m.district)].filter(Boolean).join(" · ")}
                  </div>
                </div>
              </div>
              {m.phone && <div className="text-sm">📞 {m.phone}</div>}
              <div className="text-xs font-semibold">
                {m.active ? t.staffActive || "Active" : t.staffInactive || "Inactive (hidden when adding news)"}
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => openForm(m)} className="bg-blue-500 text-white px-3 py-1 rounded-md hover:bg-blue-700">
                  {t.edit || "Edit"}
                </button>
                <button onClick={() => toggleActive(m)} className="bg-gray-500 text-white px-3 py-1 rounded-md hover:bg-gray-700">
                  {m.active ? t.deactivate || "Deactivate" : t.activate || "Activate"}
                </button>
                <button onClick={() => remove(m)} className="bg-red-500 text-white px-3 py-1 rounded-md hover:bg-red-700">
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
            className="bg-white lg:w-[40%] w-[90%] max-h-[90vh] overflow-y-auto p-6 rounded-md shadow-md space-y-3"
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
              <button type="button" disabled={saving} onClick={() => setForm(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-700">
                {t.cancel || "Cancel"}
              </button>
              <button type="submit" disabled={saving} className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 disabled:opacity-60">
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
