"use client";

import React, { useCallback, useEffect, useState } from "react";
import { css } from "@/lib/css";
import { chip, initials } from "@/lib/data";
import { api, ApiError } from "@/lib/api-client";
import type { ApiSystem } from "@/lib/map";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  roles: { role: { id: string; name: string } }[];
}
interface AdminRole {
  id: string;
  name: string;
  description: string | null;
  permissions: { permission: { id: string; key: string } }[];
  users: unknown[];
}

type Tab = "users" | "roles" | "systems";

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("users");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [systems, setSystems] = useState<ApiSystem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [userModal, setUserModal] = useState<AdminUser | "new" | null>(null);
  const [roleModal, setRoleModal] = useState<"new" | null>(null);
  const [systemModal, setSystemModal] = useState<ApiSystem | "new" | null>(null);

  const load = useCallback(async () => {
    try {
      const [u, r, s] = await Promise.all([
        api.get<AdminUser[]>("/admin/users"),
        api.get<AdminRole[]>("/admin/roles"),
        api.get<ApiSystem[]>("/admin/systems"),
      ]);
      setUsers(u);
      setRoles(r);
      setSystems(s);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "โหลดข้อมูลไม่สำเร็จ");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // permission catalog derived from the union across roles (Admin holds all)
  const permCatalog = Array.from(
    new Map(
      roles.flatMap((r) => r.permissions.map((p) => [p.permission.id, p.permission])),
    ).values(),
  );

  const tabs: [Tab, string][] = [
    ["users", "ผู้ใช้งาน"],
    ["roles", "บทบาท"],
    ["systems", "ระบบงาน (Systems)"],
  ];

  return (
    <>
      {error && (
        <div style={css("margin-bottom:14px;padding:11px 14px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:10px;font-size:13px;color:#C62828;")}>{error}</div>
      )}
      <div style={css("display:flex;background:#fff;border:1px solid #ECECEF;border-radius:11px;padding:4px;gap:3px;width:fit-content;margin-bottom:18px;")}>
        {tabs.map(([k, l]) => {
          const active = tab === k;
          return <button key={k} onClick={() => setTab(k)} style={css(`padding:8px 17px;border-radius:8px;font-size:13.5px;font-weight:600;color:${active ? "#fff" : "#6A6F77"};background:${active ? "#F97316" : "transparent"};`)}>{l}</button>;
        })}
      </div>

      {tab === "users" && (
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;overflow:hidden;")}>
          <div style={css("display:flex;align-items:center;justify-content:space-between;padding:17px 22px;border-bottom:1px solid #ECECEF;")}>
            <div style={css("font-size:15.5px;font-weight:600;")}>ผู้ใช้งานระบบ ({users.length})</div>
            <button onClick={() => setUserModal("new")} style={css("height:38px;padding:0 15px;background:#F97316;color:#fff;border-radius:9px;font-size:13.5px;font-weight:600;display:flex;align-items:center;gap:7px;")}><span style={css("font-size:16px;line-height:1;")}>+</span>เพิ่มผู้ใช้</button>
          </div>
          <div style={css("display:grid;grid-template-columns:1.4fr 1.4fr 1.2fr 100px 80px;padding:12px 22px;background:#FAFAFB;border-bottom:1px solid #ECECEF;font-size:12px;font-weight:600;color:#8A8F97;")}>
            <span>ชื่อ</span><span>อีเมล</span><span>บทบาท</span><span>สถานะ</span><span style={css("text-align:right;")}>จัดการ</span>
          </div>
          {users.map((u) => (
            <div key={u.id} style={css("display:grid;grid-template-columns:1.4fr 1.4fr 1.2fr 100px 80px;padding:14px 22px;border-bottom:1px solid #F2F3F5;align-items:center;")}>
              <span style={css("display:flex;align-items:center;gap:11px;")}><span style={css("width:34px;height:34px;border-radius:50%;background:#FFE2C7;color:#C2410C;font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:center;flex-shrink:0;")}>{initials(u.name)}</span><span style={css("font-size:14px;font-weight:500;")}>{u.name}</span></span>
              <span style={css("font-size:13.5px;color:#6A6F77;font-family:'IBM Plex Mono',monospace;")}>{u.email}</span>
              <span style={css("display:flex;gap:5px;flex-wrap:wrap;")}>{u.roles.map((r) => <span key={r.role.id} style={css(chip("#FFF1E6", "#C2410C"))}>{r.role.name}</span>)}</span>
              <span><span style={css(chip(u.isActive ? "#E7F7EE" : "#F1F2F4", u.isActive ? "#197A45" : "#9AA0A8"))}>{u.isActive ? "ใช้งาน" : "ปิดใช้งาน"}</span></span>
              <span style={css("text-align:right;")}><button onClick={() => setUserModal(u)} style={css("font-size:13px;color:#6A6F77;padding:6px 10px;border-radius:7px;font-weight:500;")}>แก้ไข</button></span>
            </div>
          ))}
        </div>
      )}

      {tab === "roles" && (
        <div>
          <div style={css("display:flex;justify-content:flex-end;margin-bottom:14px;")}>
            <button onClick={() => setRoleModal("new")} style={css("height:38px;padding:0 15px;background:#F97316;color:#fff;border-radius:9px;font-size:13.5px;font-weight:600;display:flex;align-items:center;gap:7px;")}><span style={css("font-size:16px;line-height:1;")}>+</span>เพิ่มบทบาท</button>
          </div>
          <div style={css("display:grid;grid-template-columns:repeat(3,1fr);gap:16px;")}>
            {roles.map((r) => (
              <div key={r.id} style={css("background:#fff;border:1px solid #ECECEF;border-radius:14px;padding:20px;")}>
                <div style={css("display:flex;align-items:center;justify-content:space-between;")}>
                  <span style={css("width:38px;height:38px;border-radius:10px;background:#F97316;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:15px;")}>{r.name[0]}</span>
                  <span style={css("font-size:12px;color:#A0A4AC;")}>{r.users.length} คน</span>
                </div>
                <div style={css("font-size:15.5px;font-weight:600;margin-top:14px;")}>{r.name}</div>
                <div style={css("font-size:13px;color:#8A8F97;margin-top:5px;line-height:1.5;")}>{r.description ?? "—"}</div>
                <div style={css("margin-top:14px;padding-top:13px;border-top:1px solid #F2F3F5;font-size:12.5px;color:#6A6F77;")}>{r.permissions.length} สิทธิ์การใช้งาน</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "systems" && (
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;overflow:hidden;")}>
          <div style={css("display:flex;align-items:center;justify-content:space-between;padding:17px 22px;border-bottom:1px solid #ECECEF;")}>
            <div style={css("font-size:15.5px;font-weight:600;")}>ระบบงาน &amp; การผูก ClickUp Space ({systems.length})</div>
            <button onClick={() => setSystemModal("new")} style={css("height:38px;padding:0 15px;background:#F97316;color:#fff;border-radius:9px;font-size:13.5px;font-weight:600;display:flex;align-items:center;gap:7px;")}><span style={css("font-size:16px;line-height:1;")}>+</span>เพิ่มระบบ</button>
          </div>
          <div style={css("display:grid;grid-template-columns:1.2fr 0.8fr 1fr 1fr 90px 80px;padding:12px 22px;background:#FAFAFB;border-bottom:1px solid #ECECEF;font-size:12px;font-weight:600;color:#8A8F97;")}>
            <span>ชื่อระบบ</span><span>code</span><span>ClickUp Space</span><span>Requirement List</span><span>สถานะ</span><span style={css("text-align:right;")}>จัดการ</span>
          </div>
          {systems.map((s) => (
            <div key={s.id} style={css("display:grid;grid-template-columns:1.2fr 0.8fr 1fr 1fr 90px 80px;padding:14px 22px;border-bottom:1px solid #F2F3F5;align-items:center;font-size:13.5px;")}>
              <span style={css("font-weight:500;")}>{s.name}</span>
              <span style={css("font-family:'IBM Plex Mono',monospace;color:#6A6F77;")}>{s.code}</span>
              <span style={css("color:#6A6F77;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}>{s.clickupSpaceId ?? "—"}</span>
              <span style={css("color:#6A6F77;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}>{s.clickupRequirementListId ?? "—"}</span>
              <span><span style={css(chip(s.isActive ? "#E7F7EE" : "#F1F2F4", s.isActive ? "#197A45" : "#9AA0A8"))}>{s.isActive ? "ใช้งาน" : "ปิด"}</span></span>
              <span style={css("text-align:right;")}><button onClick={() => setSystemModal(s)} style={css("font-size:13px;color:#6A6F77;padding:6px 10px;border-radius:7px;font-weight:500;")}>แก้ไข</button></span>
            </div>
          ))}
        </div>
      )}

      {userModal && (
        <UserModal
          existing={userModal === "new" ? null : userModal}
          roles={roles}
          onClose={() => setUserModal(null)}
          onSaved={() => {
            setUserModal(null);
            void load();
          }}
        />
      )}
      {roleModal && (
        <RoleModal
          perms={permCatalog}
          onClose={() => setRoleModal(null)}
          onSaved={() => {
            setRoleModal(null);
            void load();
          }}
        />
      )}
      {systemModal && (
        <SystemModal
          existing={systemModal === "new" ? null : systemModal}
          onClose={() => setSystemModal(null)}
          onSaved={() => {
            setSystemModal(null);
            void load();
          }}
        />
      )}
    </>
  );
}

// ---------- shared modal shell ----------
function ModalShell({
  title,
  onClose,
  children,
  onSave,
  saveLabel = "บันทึก",
  saving,
  canSave = true,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  onSave: () => void;
  saveLabel?: string;
  saving: boolean;
  canSave?: boolean;
}) {
  return (
    <div onClick={onClose} style={css("position:fixed;inset:0;background:rgba(26,26,30,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:24px;")}>
      <div onClick={(e) => e.stopPropagation()} style={css("background:#fff;border-radius:18px;width:100%;max-width:520px;box-shadow:0 24px 64px rgba(0,0,0,.28);animation:popIn .2s ease;overflow:hidden;")}>
        <div style={css("padding:18px 22px;border-bottom:1px solid #F2F3F5;display:flex;align-items:center;justify-content:space-between;")}>
          <div style={css("font-size:17px;font-weight:600;")}>{title}</div>
          <button onClick={onClose} style={css("width:32px;height:32px;border-radius:9px;color:#8A8F97;font-size:16px;")}>✕</button>
        </div>
        <div style={css("padding:20px 22px;display:flex;flex-direction:column;gap:16px;max-height:60vh;overflow-y:auto;")}>{children}</div>
        <div style={css("padding:14px 22px;border-top:1px solid #F2F3F5;display:flex;justify-content:flex-end;gap:11px;")}>
          <button onClick={onClose} style={css("height:42px;padding:0 18px;border:1.5px solid #ECECEF;background:#fff;border-radius:10px;font-size:14px;font-weight:500;color:#44444A;")}>ยกเลิก</button>
          <button onClick={onSave} disabled={saving || !canSave} style={css(`height:42px;padding:0 22px;background:#F97316;color:#fff;border-radius:10px;font-size:14px;font-weight:600;${saving || !canSave ? "opacity:.5;cursor:not-allowed;" : ""}`)}>{saving ? "กำลังบันทึก…" : saveLabel}</button>
        </div>
      </div>
    </div>
  );
}

const labelStyle = "display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;";
const inputStyle = "width:100%;height:44px;border:1.5px solid #E6E7EB;border-radius:10px;padding:0 14px;font-size:14px;";

function UserModal({
  existing,
  roles,
  onClose,
  onSaved,
}: {
  existing: AdminUser | null;
  roles: AdminRole[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [email, setEmail] = useState(existing?.email ?? "");
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [roleIds, setRoleIds] = useState<string[]>(existing?.roles.map((r) => r.role.id) ?? []);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleRole = (id: string) =>
    setRoleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const canSave = existing ? name.trim().length > 0 : name.trim() && email.trim() && password.length >= 8;

  const save = async () => {
    setSaving(true);
    setErr(null);
    try {
      if (existing) {
        await api.put(`/admin/users/${existing.id}`, { name, isActive, roleIds });
      } else {
        await api.post("/admin/users", { name, email, password, roleIds });
      }
      onSaved();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "บันทึกไม่สำเร็จ");
      setSaving(false);
    }
  };

  return (
    <ModalShell title={existing ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้"} onClose={onClose} onSave={save} saving={saving} canSave={Boolean(canSave)}>
      {err && <div style={css("padding:10px 12px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:9px;font-size:13px;color:#C62828;")}>{err}</div>}
      <div><label style={css(labelStyle)}>ชื่อ <span style={css("color:#E53935;")}>*</span></label><input value={name} onChange={(e) => setName(e.target.value)} style={css(inputStyle)} /></div>
      <div><label style={css(labelStyle)}>อีเมล <span style={css("color:#E53935;")}>*</span></label><input value={email} onChange={(e) => setEmail(e.target.value)} disabled={Boolean(existing)} style={css(inputStyle + (existing ? "background:#FAFAFB;color:#8A8F97;" : ""))} /></div>
      {!existing && <div><label style={css(labelStyle)}>รหัสผ่าน <span style={css("color:#E53935;")}>*</span> <span style={css("color:#A0A4AC;font-weight:400;")}>(อย่างน้อย 8 ตัว)</span></label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={css(inputStyle)} /></div>}
      {existing && (
        <label style={css("display:flex;align-items:center;gap:9px;font-size:13.5px;color:#44444A;cursor:pointer;")}>
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> เปิดใช้งาน
        </label>
      )}
      <div>
        <label style={css(labelStyle)}>บทบาท</label>
        <div style={css("display:flex;flex-wrap:wrap;gap:8px;")}>
          {roles.map((r) => {
            const on = roleIds.includes(r.id);
            return <button key={r.id} onClick={() => toggleRole(r.id)} style={css(`padding:7px 13px;border-radius:9px;font-size:13px;font-weight:500;border:1.5px solid ${on ? "#F97316" : "#E6E7EB"};background:${on ? "#FFF7ED" : "#fff"};color:${on ? "#C2410C" : "#6A6F77"};`)}>{r.name}</button>;
          })}
        </div>
      </div>
    </ModalShell>
  );
}

function RoleModal({
  perms,
  onClose,
  onSaved,
}: {
  perms: { id: string; key: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissionIds, setPermissionIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (id: string) =>
    setPermissionIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const save = async () => {
    setSaving(true);
    setErr(null);
    try {
      await api.post("/admin/roles", { name, description, permissionIds });
      onSaved();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "บันทึกไม่สำเร็จ");
      setSaving(false);
    }
  };

  return (
    <ModalShell title="เพิ่มบทบาท" onClose={onClose} onSave={save} saving={saving} canSave={name.trim().length > 0}>
      {err && <div style={css("padding:10px 12px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:9px;font-size:13px;color:#C62828;")}>{err}</div>}
      <div><label style={css(labelStyle)}>ชื่อบทบาท <span style={css("color:#E53935;")}>*</span></label><input value={name} onChange={(e) => setName(e.target.value)} style={css(inputStyle)} /></div>
      <div><label style={css(labelStyle)}>คำอธิบาย</label><input value={description} onChange={(e) => setDescription(e.target.value)} style={css(inputStyle)} /></div>
      <div>
        <label style={css(labelStyle)}>สิทธิ์การใช้งาน</label>
        <div style={css("display:flex;flex-direction:column;gap:7px;")}>
          {perms.map((p) => {
            const on = permissionIds.includes(p.id);
            return (
              <label key={p.id} style={css("display:flex;align-items:center;gap:9px;font-size:13px;color:#44444A;cursor:pointer;font-family:'IBM Plex Mono',monospace;")}>
                <input type="checkbox" checked={on} onChange={() => toggle(p.id)} /> {p.key}
              </label>
            );
          })}
          {perms.length === 0 && <span style={css("font-size:13px;color:#A0A4AC;")}>ไม่พบรายการสิทธิ์</span>}
        </div>
      </div>
    </ModalShell>
  );
}

function SystemModal({
  existing,
  onClose,
  onSaved,
}: {
  existing: ApiSystem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [code, setCode] = useState(existing?.code ?? "");
  const [spaceId, setSpaceId] = useState(existing?.clickupSpaceId ?? "");
  const [listId, setListId] = useState(existing?.clickupRequirementListId ?? "");
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setErr(null);
    const body = {
      name,
      code,
      clickupSpaceId: spaceId || undefined,
      clickupRequirementListId: listId || undefined,
      isActive,
    };
    try {
      if (existing) await api.put(`/admin/systems/${existing.id}`, body);
      else await api.post("/admin/systems", body);
      onSaved();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "บันทึกไม่สำเร็จ");
      setSaving(false);
    }
  };

  return (
    <ModalShell title={existing ? "แก้ไขระบบงาน" : "เพิ่มระบบงาน"} onClose={onClose} onSave={save} saving={saving} canSave={name.trim().length > 0 && code.trim().length > 0}>
      {err && <div style={css("padding:10px 12px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:9px;font-size:13px;color:#C62828;")}>{err}</div>}
      <div><label style={css(labelStyle)}>ชื่อระบบ <span style={css("color:#E53935;")}>*</span></label><input value={name} onChange={(e) => setName(e.target.value)} style={css(inputStyle)} /></div>
      <div><label style={css(labelStyle)}>code <span style={css("color:#E53935;")}>*</span></label><input value={code} onChange={(e) => setCode(e.target.value)} style={css(inputStyle + "font-family:'IBM Plex Mono',monospace;")} /></div>
      <div><label style={css(labelStyle)}>ClickUp Space ID</label><input value={spaceId} onChange={(e) => setSpaceId(e.target.value)} placeholder="เช่น 90120001234" style={css(inputStyle + "font-family:'IBM Plex Mono',monospace;")} /></div>
      <div><label style={css(labelStyle)}>Requirement List ID</label><input value={listId} onChange={(e) => setListId(e.target.value)} placeholder="list id ของ Requirement" style={css(inputStyle + "font-family:'IBM Plex Mono',monospace;")} /></div>
      <label style={css("display:flex;align-items:center;gap:9px;font-size:13.5px;color:#44444A;cursor:pointer;")}>
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> เปิดใช้งาน (แสดงใน dropdown)
      </label>
    </ModalShell>
  );
}
