import React, { useEffect, useState } from "react";
import { Cloud, Check, Pencil, Plus, Trash2, Users, X, Download, Upload } from "lucide-react";

export interface LearnerProfile {
  id: string;
  name: string;
  targetBand: number;
  avatarColor: string;
  rev: number;
  day: number;
  xp: number;
  active: boolean;
  syncUrl?: string;
  lastSyncedRev?: number;
  lastSyncedAt?: string;
  hasSyncToken?: boolean;
}

const COLORS = [
  "#ffd496",
  "#6be0b5",
  "#88baf2",
  "#b9a4f5",
  "#f28e63",
  "#f2c95e",
];

export function ProfileModal({
  open,
  onClose,
  api,
  profilesData,
  onProfilesChanged,
  onSwitchProfile,
  onSyncApplied,
  flushSave,
}: {
  open: boolean;
  onClose: () => void;
  api: (path: string, body?: any, method?: string) => Promise<any>;
  profilesData: { activeId: string; profiles: LearnerProfile[] };
  onProfilesChanged: (data: { activeId: string; profiles: LearnerProfile[] }) => void;
  onSwitchProfile: (profileId: string) => Promise<void>;
  onSyncApplied: (data: any) => void;
  flushSave: () => Promise<void>;
}) {
  const [tab, setTab] = useState<"profiles" | "sync">("profiles");
  const [name, setName] = useState("");
  const [band, setBand] = useState(7.0);
  const [color, setColor] = useState(COLORS[1]);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editBand, setEditBand] = useState(7.0);
  const [editColor, setEditColor] = useState(COLORS[0]);
  const [syncUrl, setSyncUrl] = useState("");
  const [syncToken, setSyncToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const list = profilesData?.profiles || [];
  const active = list.find((p) => p.id === profilesData?.activeId) || list[0];

  useEffect(() => {
    if (!open) return;
    setMsg("");
    setErr("");
    setEditing(null);
    setSyncUrl(active?.syncUrl || "");
    setSyncToken("");
  }, [open, active?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await flushSave();
      const updated = await api("profiles", {
        name: name.trim(),
        targetBand: band,
        avatarColor: color,
        activate: true,
      });
      onProfilesChanged(updated);
      await onSwitchProfile(updated.activeId);
      setName("");
      setMsg("پروفایل جدید ساخته و فعال شد.");
    } catch (e: any) {
      setErr(e?.message || "Could not create profile.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(profileId: string) {
    if (!editName.trim() || busy) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const updated = await api(
        "profiles/" + profileId,
        { name: editName.trim(), targetBand: editBand, avatarColor: editColor },
        "PATCH",
      );
      onProfilesChanged(updated);
      setEditing(null);
      setMsg("تغییرات پروفایل ذخیره شد.");
    } catch (e: any) {
      setErr(e?.message || "Could not update profile.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(profile: LearnerProfile) {
    if (list.length <= 1 || busy) return;
    if (!confirm(`Delete profile "${profile.name}" and its local progress?`)) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const updated = await api("profiles/" + profile.id, null, "DELETE");
      onProfilesChanged(updated);
      if (profile.id === active?.id) {
        await onSwitchProfile(updated.activeId);
      }
      setMsg("پروفایل حذف شد.");
    } catch (e: any) {
      setErr(e?.message || "Could not delete profile.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSyncConfig() {
    if (!active || busy) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      let updated = await api(
        "profiles/" + active.id,
        { syncUrl: syncUrl.trim() },
        "PATCH",
      );
      if (syncToken.trim()) {
        updated = await api("profiles/" + active.id + "/sync-token", {
          token: syncToken.trim(),
        });
        setSyncToken("");
      }
      onProfilesChanged(updated);
      setMsg("تنظیمات همگام‌سازی ذخیره شد.");
    } catch (e: any) {
      setErr(e?.message || "Could not save sync settings.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClearToken() {
    if (!active || busy) return;
    setBusy(true);
    setErr("");
    try {
      const updated = await api("profiles/" + active.id + "/sync-token", { token: "" });
      onProfilesChanged(updated);
      setMsg("توکن همگام‌سازی حذف شد.");
    } catch (e: any) {
      setErr(e?.message || "Could not clear token.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoteSync() {
    if (!active || busy) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await flushSave();
      if (syncUrl.trim() !== (active.syncUrl || "")) {
        const saved = await api(
          "profiles/" + active.id,
          { syncUrl: syncUrl.trim() },
          "PATCH",
        );
        onProfilesChanged(saved);
      }
      const res = await api("sync/remote", {});
      onSyncApplied(res);
      setMsg("همگام‌سازی با سرور آنلاین انجام شد.");
    } catch (e: any) {
      setErr(e?.message || "Sync server unavailable.");
    } finally {
      setBusy(false);
    }
  }

  async function handleExportSnapshot() {
    if (!active || busy) return;
    setBusy(true);
    setErr("");
    try {
      await flushSave();
      const snap = await api("sync/snapshot");
      const blob = new Blob([JSON.stringify(snap, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `summit-sync-${active.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "learner"}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg("فایل همگام‌سازی دانلود شد.");
    } catch (e: any) {
      setErr(e?.message || "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleImportSnapshot(file: File) {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await flushSave();
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api("sync/merge", parsed);
      onSyncApplied(res);
      setMsg("اطلاعات فایل بدون حذف پیشرفت فعلی ادغام (merge) شد.");
    } catch (e: any) {
      setErr(e?.message || "Invalid sync snapshot file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="cmdBackdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Learner profiles"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdBox profileModal">
        <div className="profileModalHead">
          <div>
            <div className="eyebrow">USER MANAGEMENT · مدیریت کاربران</div>
            <h2>Learner profiles</h2>
          </div>
          <button type="button" className="themeToggle" aria-label="Close profiles" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="profileTabs">
          <button
            type="button"
            className={tab === "profiles" ? "selected" : ""}
            onClick={() => setTab("profiles")}
          >
            <Users size={15} /> Profiles · پروفایل‌ها ({list.length})
          </button>
          <button
            type="button"
            className={tab === "sync" ? "selected" : ""}
            onClick={() => setTab("sync")}
          >
            <Cloud size={15} /> Online Sync · همگام‌سازی
          </button>
        </div>

        <div className="profileModalBody">
          {err && <div className="profileAlert error">{err}</div>}
          {msg && <div className="profileAlert ok" dir="rtl">{msg}</div>}

          {tab === "profiles" ? (
            <>
              <div className="profileList">
                {list.map((p) => {
                  const isActive = p.id === profilesData.activeId;
                  const isEdit = editing === p.id;
                  return (
                    <div
                      key={p.id}
                      className={"profileCard" + (isActive ? " active" : "")}
                    >
                      {isEdit ? (
                        <div className="profileEditForm">
                          <div className="row" style={{ flexWrap: "wrap" }}>
                            <input
                              aria-label="Edit profile name"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              style={{ flex: "1 1 180px" }}
                            />
                            <select
                              aria-label="Edit target band"
                              value={editBand}
                              onChange={(e) => setEditBand(+e.target.value)}
                            >
                              {[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => (
                                <option key={b} value={b}>
                                  Band {b.toFixed(1)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="colorSwatches">
                            {COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                aria-label={"Color " + c}
                                className={"swatch" + (editColor === c ? " chosen" : "")}
                                style={{ background: c }}
                                onClick={() => setEditColor(c)}
                              />
                            ))}
                          </div>
                          <div className="row" style={{ justifyContent: "flex-start" }}>
                            <button
                              type="button"
                              className="primary"
                              disabled={busy}
                              onClick={() => handleSaveEdit(p.id)}
                            >
                              Save
                            </button>
                            <button type="button" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div
                            className="profileAvatar"
                            style={{ background: p.avatarColor || COLORS[0] }}
                          >
                            {(p.name || "L").charAt(0).toUpperCase()}
                          </div>
                          <div className="grow">
                            <strong>
                              {p.name}{" "}
                              {isActive && <span className="cmdBadge activeBadge">Active</span>}
                            </strong>
                            <small>
                              Band {Number(p.targetBand).toFixed(1)} · Day {p.day || 1}/90 ·{" "}
                              {p.xp || 0} XP
                            </small>
                          </div>
                          <div className="profileCardActions">
                            {!isActive && (
                              <button
                                type="button"
                                className="primary"
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true);
                                  setErr("");
                                  try {
                                    await flushSave();
                                    await onSwitchProfile(p.id);
                                    onClose();
                                  } catch (e: any) {
                                    setErr(e?.message || "Could not switch profile.");
                                  } finally {
                                    setBusy(false);
                                  }
                                }}
                              >
                                <Check size={14} /> Switch
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={"Edit " + p.name}
                              onClick={() => {
                                setEditing(p.id);
                                setEditName(p.name);
                                setEditBand(Number(p.targetBand) || 7.0);
                                setEditColor(p.avatarColor || COLORS[0]);
                              }}
                            >
                              <Pencil size={14} />
                            </button>
                            {list.length > 1 && (
                              <button
                                type="button"
                                aria-label={"Delete " + p.name}
                                disabled={busy}
                                onClick={() => handleDelete(p)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <form className="profileCreateBox" onSubmit={handleCreate}>
                <h3>Create new profile · پروفایل جدید</h3>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <input
                    aria-label="New profile name"
                    placeholder="Learner name (e.g. Sara, Ali)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ flex: "1 1 200px" }}
                  />
                  <select
                    aria-label="Target band"
                    value={band}
                    onChange={(e) => setBand(+e.target.value)}
                  >
                    {[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => (
                      <option key={b} value={b}>
                        Band {b.toFixed(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="row" style={{ flexWrap: "wrap", marginTop: 6 }}>
                  <div className="colorSwatches">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={"New avatar color " + c}
                        className={"swatch" + (color === c ? " chosen" : "")}
                        style={{ background: c }}
                        onClick={() => setColor(c)}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="primary"
                    disabled={busy || !name.trim()}
                  >
                    <Plus size={15} /> Create &amp; switch
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="syncBox">
              <p className="muted" dir="rtl" style={{ marginTop: 0 }}>
                هر پروفایل یک شناسهٔ یکتا (<code>{active?.id}</code>) دارد و
                پیشرفت آن مستقل ذخیره می‌شود. با پروتکل{" "}
                <strong>Sync Protocol v1</strong> می‌توانید پیشرفت را بدون حذف
                تمرین‌ها بین دو سیستم ادغام کنید یا به سرور همگام‌سازی شخصی
                متصل شوید.
              </p>
              <div className="profileCard" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                <strong>Remote Sync Server (Optional)</strong>
                <input
                  aria-label="Sync server URL"
                  placeholder="https://sync.example.com/v1/merge"
                  value={syncUrl}
                  onChange={(e) => setSyncUrl(e.target.value)}
                />
                <input
                  type="password"
                  aria-label="Sync token"
                  placeholder={
                    active?.hasSyncToken
                      ? "Token saved in OS Keyring (leave blank to keep)"
                      : "Bearer token (optional · stored in OS Keyring)"
                  }
                  value={syncToken}
                  onChange={(e) => setSyncToken(e.target.value)}
                />
                <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start" }}>
                  <button type="button" disabled={busy} onClick={handleSaveSyncConfig}>
                    Save settings
                  </button>
                  <button
                    type="button"
                    className="primary"
                    disabled={busy || !syncUrl.trim()}
                    onClick={handleRemoteSync}
                  >
                    <Cloud size={15} /> Sync now · همگام‌سازی آنلاین
                  </button>
                  {active?.hasSyncToken && (
                    <button type="button" disabled={busy} onClick={handleClearToken}>
                      Clear token
                    </button>
                  )}
                </div>
                <small className="muted">
                  {active?.lastSyncedAt
                    ? `Last synced: ${active.lastSyncedAt} (rev ${active.lastSyncedRev})`
                    : "Not synced with a remote server yet."}
                </small>
              </div>

              <div className="profileCard" style={{ flexDirection: "column", alignItems: "stretch", gap: 8, marginTop: 12 }}>
                <strong>Manual snapshot sync (works offline)</strong>
                <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start" }}>
                  <button type="button" disabled={busy} onClick={handleExportSnapshot}>
                    <Download size={15} /> Export sync snapshot
                  </button>
                  <label className="syncUploadLabel">
                    <Upload size={15} /> Import &amp; merge snapshot
                    <input
                      type="file"
                      accept=".json,application/json"
                      hidden
                      disabled={busy}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.currentTarget.value = "";
                        if (f) void handleImportSnapshot(f);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
