"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { css } from "@/lib/css";
import { Icon, type IconName } from "@/components/Icons";
import { STATUSES, chip, initials, typeMeta, type ItemType } from "@/lib/data";
import { api, ApiError, getToken, setToken } from "@/lib/api-client";
import AdminPanel from "@/components/AdminPanel";
import {
  mapApiItem,
  fmtDate,
  STATUS_VIEW,
  type ApiSystem,
  type ApiWorkItem,
  type MappedItem,
} from "@/lib/map";

type Screen =
  | "dashboard"
  | "list"
  | "detail"
  | "new"
  | "approvals"
  | "reports"
  | "admin";

type ModalAction = "approve" | "reject" | "transition";
interface ModalState {
  action: ModalAction;
  id: string;
}

interface DashboardSummary {
  totalOpen: number;
  deployed: number;
  pending: number;
  byType: { type: string; count: number }[];
  daily: { date: string; opened: number }[];
}

interface ReportData {
  total: number;
  rows: { type: string; open: number; dev: number; pending: number; deploy: number }[];
}

interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string; roles: string[]; perms: string[] };
}

const STATUS_LABELS = STATUSES; // display order: Request, Approve, ...

export default function FsdApp() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [collapsed, setCollapsed] = useState(false);

  const [email, setEmail] = useState("somchai@company.co.th");
  const [password, setPassword] = useState("demo1234");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [userName, setUserName] = useState("ผู้ใช้");

  const [typeFilter, setTypeFilter] = useState<ItemType | "all">("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [systems, setSystems] = useState<ApiSystem[]>([]);
  const [items, setItems] = useState<ApiWorkItem[]>([]);
  const [approvals, setApprovals] = useState<ApiWorkItem[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [report, setReport] = useState<ReportData | null>(null);
  const [detail, setDetail] = useState<ApiWorkItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [modal, setModal] = useState<ModalState | null>(null);
  const [sigDrawn, setSigDrawn] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const sigClearRef = useRef<(() => void) | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const logout = useCallback(() => {
    setToken(null);
    setLoggedIn(false);
    setItems([]);
    setApprovals([]);
    setSummary(null);
  }, []);

  const onAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) logout();
    },
    [logout],
  );

  const loadData = useCallback(async () => {
    try {
      const [sys, list, appr, sum] = await Promise.all([
        api.get<ApiSystem[]>("/systems"),
        api.get<{ items: ApiWorkItem[] }>("/work-items?pageSize=100"),
        api.get<ApiWorkItem[]>("/approvals"),
        api.get<DashboardSummary>("/dashboard/summary"),
      ]);
      setSystems(sys);
      setItems(list.items);
      setApprovals(appr);
      setSummary(sum);
    } catch (err) {
      onAuthError(err);
    }
  }, [onAuthError]);

  // Restore session on mount.
  useEffect(() => {
    if (getToken()) {
      setLoggedIn(true);
      void loadData().finally(() => setBooting(false));
    } else {
      setBooting(false);
    }
  }, [loadData]);

  const doLogin = async () => {
    setLoggingIn(true);
    setLoginError(null);
    try {
      const result = await api.post<LoginResult>("/auth/login", { email, password });
      setToken(result.accessToken);
      setUserName(result.user.name);
      setLoggedIn(true);
      setScreen("dashboard");
      await loadData();
    } catch (err) {
      setLoginError(err instanceof ApiError ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
    } finally {
      setLoggingIn(false);
    }
  };

  const openItem = async (id: string) => {
    setSelectedId(id);
    setScreen("detail");
    setDetail(null);
    try {
      setDetail(await api.get<ApiWorkItem>(`/work-items/${id}`));
    } catch (err) {
      onAuthError(err);
    }
  };

  const goScreen = (s: Screen) => {
    setScreen(s);
    if (s === "reports") {
      api
        .get<ReportData>("/reports")
        .then(setReport)
        .catch(onAuthError);
    }
  };

  const createItem = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      await api.post("/work-items", payload);
      await loadData();
      setScreen("list");
    } catch (err) {
      onAuthError(err);
      alert(err instanceof ApiError ? err.message : "สร้างงานไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const openSig = (action: ModalAction, id: string) => {
    setModal({ action, id });
    setSigDrawn(false);
    setRejectReason("");
  };
  const closeModal = () => {
    setModal(null);
    setSigDrawn(false);
  };

  const confirmModal = async () => {
    if (!modal) return;
    if (modal.action !== "reject" && !sigDrawn) return;
    const signature = sigCanvasRef.current?.toDataURL() ?? "signed";
    setBusy(true);
    try {
      if (modal.action === "approve") {
        await api.post(`/approvals/${modal.id}/approve`, { signature });
      } else if (modal.action === "reject") {
        await api.post(`/approvals/${modal.id}/reject`, { reason: rejectReason });
      } else {
        await api.post(`/work-items/${modal.id}/transition`, { signature });
      }
      await loadData();
      if (selectedId && screen === "detail") {
        setDetail(await api.get<ApiWorkItem>(`/work-items/${selectedId}`));
      }
      setModal(null);
      setSigDrawn(false);
      setRejectReason("");
    } catch (err) {
      onAuthError(err);
      alert(err instanceof ApiError ? err.message : "ดำเนินการไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const setSigCanvas = useCallback((node: HTMLCanvasElement | null) => {
    const el = node as (HTMLCanvasElement & { _wired?: boolean }) | null;
    sigCanvasRef.current = node;
    if (!el || el._wired) return;
    el._wired = true;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#1A1A1E";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let drawing = false;
    let last = { x: 0, y: 0 };
    let dirty = false;
    const pos = (e: MouseEvent | TouchEvent) => {
      const r = el.getBoundingClientRect();
      const touch = "touches" in e ? e.touches[0] : null;
      const cx = touch ? touch.clientX : (e as MouseEvent).clientX;
      const cy = touch ? touch.clientY : (e as MouseEvent).clientY;
      return { x: (cx - r.left) * (el.width / r.width), y: (cy - r.top) * (el.height / r.height) };
    };
    const down = (e: MouseEvent | TouchEvent) => {
      drawing = true;
      last = pos(e);
      if (!dirty) {
        dirty = true;
        setSigDrawn(true);
      }
      e.preventDefault();
    };
    const move = (e: MouseEvent | TouchEvent) => {
      if (!drawing) return;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
      e.preventDefault();
    };
    const up = () => {
      drawing = false;
    };
    el.addEventListener("mousedown", down);
    el.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    el.addEventListener("touchstart", down, { passive: false });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", up);
    sigClearRef.current = () => {
      ctx.clearRect(0, 0, el.width, el.height);
      dirty = false;
      setSigDrawn(false);
    };
  }, []);

  // ---------- derived ----------
  const all = items.map(mapApiItem);
  const pendingApprovals = approvals.map(mapApiItem);
  const pendingCount = pendingApprovals.length;
  const activeKey: Screen = screen === "detail" || screen === "new" ? "list" : screen;

  if (booting) {
    return (
      <div style={css("min-height:100vh;display:flex;align-items:center;justify-content:center;color:#A0A4AC;font-size:14px;")}>
        กำลังโหลด…
      </div>
    );
  }

  // ===================== LOGIN =====================
  if (!loggedIn) {
    return (
      <div style={css("min-height:100vh;color:#1A1A1E;")}>
        <div style={css("display:flex;min-height:100vh;")}>
          <div style={css("flex:1;background:linear-gradient(150deg,#F97316 0%,#EA580C 60%,#C2410C 100%);position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:56px;color:#fff;")}>
            <div style={css("position:absolute;width:520px;height:520px;border-radius:50%;background:rgba(255,255,255,.08);top:-160px;right:-140px;")} />
            <div style={css("position:absolute;width:360px;height:360px;border-radius:50%;background:rgba(255,255,255,.06);bottom:-120px;left:-80px;")} />
            <div style={css("display:flex;align-items:center;gap:13px;position:relative;")}>
              <div style={css("width:44px;height:44px;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;color:#EA580C;font-size:20px;font-family:'IBM Plex Mono',monospace;")}>F</div>
              <span style={css("font-weight:600;font-size:19px;letter-spacing:.3px;")}>FSD Management</span>
            </div>
            <div style={css("position:relative;")}>
              <div style={css("font-size:40px;font-weight:600;line-height:1.25;max-width:460px;")}>บริหารงานพัฒนา<br />ตั้งแต่คำขอจนถึง Deploy</div>
              <p style={css("margin-top:20px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.85);max-width:420px;")}>เปิดคำขอ ติดตามสถานะ อนุมัติงาน และดูรายงานสรุป ครบในที่เดียว — รองรับทั้ง Change Request, Issue และ New Requirement</p>
            </div>
            <div style={css("position:relative;font-size:13px;color:rgba(255,255,255,.7);")}>© 2026 FSD Management System</div>
          </div>
          <div style={css("flex:1;display:flex;align-items:center;justify-content:center;background:#fff;padding:40px;")}>
            <div style={css("width:100%;max-width:380px;animation:fadeUp .5s ease;")}>
              <div style={css("font-size:26px;font-weight:600;")}>เข้าสู่ระบบ</div>
              <p style={css("color:#6A6F77;margin-top:8px;font-size:15px;")}>ยินดีต้อนรับกลับ กรุณาเข้าสู่ระบบเพื่อดำเนินการ</p>
              <div style={css("margin-top:32px;")}>
                <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>อีเมล</label>
                <div style={css("display:flex;align-items:center;gap:10px;border:1.5px solid #E6E7EB;border-radius:11px;padding:0 14px;background:#FAFAFB;height:48px;")}>
                  <span style={css("color:#A0A4AC;font-size:16px;")}>@</span>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.co.th" style={css("border:none;background:none;flex:1;font-size:15px;color:#1A1A1E;height:100%;")} />
                </div>
              </div>
              <div style={css("margin-top:18px;")}>
                <div style={css("display:flex;align-items:center;justify-content:space-between;margin-bottom:7px;")}>
                  <label style={css("font-size:13px;font-weight:500;color:#44444A;")}>รหัสผ่าน</label>
                  <a href="/forgot-password" style={css("font-size:12.5px;color:#F97316;font-weight:500;")}>ลืมรหัสผ่าน?</a>
                </div>
                <div style={css("display:flex;align-items:center;gap:10px;border:1.5px solid #E6E7EB;border-radius:11px;padding:0 14px;background:#FAFAFB;height:48px;")}>
                  <span style={css("width:13px;height:14px;border:1.6px solid #A0A4AC;border-radius:3px;border-top-left-radius:7px;border-top-right-radius:7px;display:inline-block;")} />
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doLogin()} placeholder="••••••••" style={css("border:none;background:none;flex:1;font-size:15px;color:#1A1A1E;height:100%;")} />
                </div>
              </div>
              {loginError && (
                <div style={css("margin-top:14px;padding:11px 14px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:10px;font-size:13px;color:#C62828;")}>{loginError}</div>
              )}
              <button onClick={doLogin} disabled={loggingIn} style={css(`width:100%;height:50px;margin-top:22px;background:#F97316;color:#fff;border-radius:11px;font-size:16px;font-weight:600;box-shadow:0 6px 16px rgba(249,115,22,.32);${loggingIn ? "opacity:.6;" : ""}`)}>{loggingIn ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</button>
              <div style={css("margin-top:22px;padding:13px 15px;background:#FFF7ED;border:1px solid #FFE2C7;border-radius:10px;font-size:12.5px;color:#9A5B2A;line-height:1.6;")}>
                <strong style={css("color:#C2410C;")}>เดโม:</strong> อีเมล <code>somchai@company.co.th</code> / รหัส <code>demo1234</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===================== APP SHELL =====================
  const navDefs: { key: Screen; label: string; icon: IconName; badge?: string | null }[] = [
    { key: "dashboard", label: "แดชบอร์ด", icon: "dashboard" },
    { key: "list", label: "รายการงาน", icon: "list" },
    { key: "approvals", label: "รออนุมัติ", icon: "approvals", badge: pendingCount ? String(pendingCount) : null },
    { key: "reports", label: "รายงาน", icon: "reports" },
    { key: "admin", label: "จัดการระบบ", icon: "admin" },
  ];

  const titles: Record<Screen, [string, string]> = {
    dashboard: ["ภาพรวม", "แดชบอร์ด"],
    list: ["งานทั้งหมด", "รายการ Work Items"],
    detail: ["งานทั้งหมด", "รายละเอียดงาน"],
    new: ["งานทั้งหมด", "เปิด Work Item ใหม่"],
    approvals: ["การอนุมัติ", "งานที่รอคุณอนุมัติ"],
    reports: ["รายงาน", "รายงานสรุป"],
    admin: ["ตั้งค่า", "จัดการระบบ"],
  };
  const [breadcrumb, pageTitle] = titles[screen];

  return (
    <div style={css("min-height:100vh;color:#1A1A1E;")}>
      <div style={css("display:flex;height:100vh;overflow:hidden;")}>
        {/* SIDEBAR */}
        <aside style={css(`width:${collapsed ? "76px" : "248px"};flex-shrink:0;background:#fff;border-right:1px solid #ECECEF;display:flex;flex-direction:column;padding:14px 14px 0;transition:width .2s ease;`)}>
          <div style={css("display:flex;align-items:center;gap:12px;padding:0 8px;height:64px;flex-shrink:0;")}>
            <div style={css("width:36px;height:36px;border-radius:10px;background:#F97316;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:17px;font-family:'IBM Plex Mono',monospace;flex-shrink:0;")}>F</div>
            {!collapsed && <span style={css("font-weight:600;font-size:15.5px;white-space:nowrap;")}>FSD <span style={css("color:#EA580C;")}>System</span></span>}
          </div>
          {!collapsed && <div style={css("padding:18px 14px 8px;font-size:11px;font-weight:600;letter-spacing:.6px;color:#A0A4AC;text-transform:uppercase;")}>เมนูหลัก</div>}
          <nav style={css("display:flex;flex-direction:column;gap:3px;padding:6px 8px;")}>
            {navDefs.map((n) => {
              const active = n.key === activeKey;
              return (
                <button key={n.key} onClick={() => goScreen(n.key)} title={n.label} style={css(`display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;border-radius:10px;transition:background .12s;color:${active ? "#C2410C" : "#44444A"};background:${active ? "#FFF3E9" : "transparent"};${collapsed ? "justify-content:center;" : ""}`)}>
                  <span style={css("width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;")}><Icon name={n.icon} color={active ? "#C2410C" : "#7A7F87"} /></span>
                  {!collapsed && <span style={css(`flex:1;text-align:left;font-size:14px;font-weight:${active ? "600" : "500"};white-space:nowrap;`)}>{n.label}</span>}
                  {!collapsed && n.badge && <span style={css(`margin-left:auto;background:${active ? "#F97316" : "#FFD8BD"};color:${active ? "#fff" : "#C2410C"};font-size:11px;font-weight:700;min-width:20px;height:20px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;padding:0 6px;`)}>{n.badge}</span>}
                </button>
              );
            })}
          </nav>
          <div style={css("margin-top:auto;padding:10px 8px;border-top:1px solid #EEEFF2;")}>
            <button onClick={() => setCollapsed(!collapsed)} style={css("display:flex;align-items:center;gap:12px;width:100%;padding:10px 11px;border-radius:9px;color:#6A6F77;font-size:14px;")}>
              <span style={css("width:22px;display:inline-flex;justify-content:center;flex-shrink:0;")}><span style={{ display: "inline-block", transform: collapsed ? "rotate(180deg)" : "none", fontSize: "15px", color: "#8A8F97" }}>«</span></span>
              {!collapsed && <span style={css("white-space:nowrap;")}>ย่อเมนู</span>}
            </button>
          </div>
        </aside>

        {/* MAIN */}
        <div style={css("flex:1;display:flex;flex-direction:column;min-width:0;")}>
          <header style={css("height:64px;flex-shrink:0;background:#fff;border-bottom:1px solid #ECECEF;display:flex;align-items:center;padding:0 26px;gap:18px;")}>
            <div style={css("min-width:0;flex-shrink:0;")}>
              <div style={css("font-size:12px;color:#A0A4AC;font-weight:500;white-space:nowrap;")}>{breadcrumb}</div>
              <div style={css("font-size:18px;font-weight:600;line-height:1.2;white-space:nowrap;")}>{pageTitle}</div>
            </div>
            <div style={css("flex:1;min-width:16px;")} />
            <div style={css("display:flex;align-items:center;gap:10px;border:1.5px solid #ECECEF;border-radius:10px;height:40px;padding:0 13px;width:280px;min-width:120px;background:#FAFAFB;")}>
              <span style={css("width:15px;height:15px;border:1.8px solid #A0A4AC;border-radius:50%;flex-shrink:0;position:relative;")}><span style={css("position:absolute;width:7px;height:1.8px;background:#A0A4AC;bottom:-3px;right:-4px;transform:rotate(45deg);")} /></span>
              <input
                value={searchInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchInput(val);
                  setScreen("list");
                  if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
                  searchDebounceRef.current = setTimeout(() => setSearchQ(val.trim().toLowerCase()), 300);
                }}
                placeholder="ค้นหา ref. / หัวข้องาน…"
                style={css("border:none;background:none;flex:1;font-size:14px;min-width:0;")}
              />
              {searchInput && (
                <button onClick={() => { setSearchInput(""); setSearchQ(""); }} style={css("color:#A0A4AC;font-size:16px;line-height:1;padding:0 2px;")}>×</button>
              )}
            </div>
            <button onClick={() => setScreen("new")} style={css("height:40px;padding:0 16px;background:#F97316;color:#fff;border-radius:10px;font-size:14px;font-weight:600;display:flex;align-items:center;gap:8px;white-space:nowrap;box-shadow:0 3px 9px rgba(249,115,22,.28);")}><span style={css("font-size:18px;line-height:1;")}>+</span>เปิดงานใหม่</button>
            <div style={css("width:1px;height:30px;background:#ECECEF;")} />
            <button onClick={logout} title="ออกจากระบบ" style={css("display:flex;align-items:center;gap:9px;padding:5px 6px 5px 5px;border-radius:24px;")}>
              <span style={css("width:34px;height:34px;border-radius:50%;background:#FFF1E6;color:#C2410C;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px;")}>{initials(userName)}</span>
              <span style={css("text-align:left;line-height:1.25;")}><span style={css("display:block;font-size:13px;font-weight:600;")}>{userName}</span><span style={css("display:block;font-size:11.5px;color:#A0A4AC;")}>ออกจากระบบ</span></span>
            </button>
          </header>

          <main style={css("flex:1;overflow-y:auto;padding:26px 30px 48px;")}>
            <div style={css("animation:fadeUp .35s ease;")}>
              {screen === "dashboard" && <Dashboard all={all} summary={summary} pending={pendingApprovals} openItem={openItem} goList={() => setScreen("list")} goApprovals={() => setScreen("approvals")} />}
              {screen === "list" && <WorkItemsList all={all} typeFilter={typeFilter} setTypeFilter={setTypeFilter} openItem={openItem} searchQ={searchQ} />}
              {screen === "detail" && <WorkItemDetail detail={detail} goList={() => setScreen("list")} openTransition={() => selectedId && openSig("transition", selectedId)} />}
              {screen === "new" && <NewWorkItem systems={systems} goList={() => setScreen("list")} submit={createItem} busy={busy} />}
              {screen === "approvals" && <Approvals items={pendingApprovals} openSig={openSig} />}
              {screen === "reports" && <Reports report={report} pendingCount={pendingCount} />}
              {screen === "admin" && <AdminPanel />}
            </div>
          </main>
        </div>

        {modal && (
          <SignatureModal
            modal={modal}
            item={all.find((i) => i.id === modal.id) ?? pendingApprovals.find((i) => i.id === modal.id) ?? null}
            sigDrawn={sigDrawn}
            rejectReason={rejectReason}
            onRejectReason={setRejectReason}
            setSigCanvas={setSigCanvas}
            clearSig={() => sigClearRef.current?.()}
            closeModal={closeModal}
            confirmModal={confirmModal}
            busy={busy}
          />
        )}
      </div>
    </div>
  );
}

// helper: next display status
function nextDisplay(status: string): string | null {
  const i = STATUS_LABELS.indexOf(status as (typeof STATUS_LABELS)[number]);
  return i >= 0 && i < STATUS_LABELS.length - 1 ? STATUS_LABELS[i + 1] : null;
}

// ===================== DASHBOARD =====================
function Dashboard({
  all,
  summary,
  pending,
  openItem,
  goList,
  goApprovals,
}: {
  all: MappedItem[];
  summary: DashboardSummary | null;
  pending: MappedItem[];
  openItem: (id: string) => void;
  goList: () => void;
  goApprovals: () => void;
}) {
  const devCount = all.filter((i) => ["StartDev", "QATest", "CodeReview"].includes(i.status)).length;
  const stats = [
    { label: "งานที่เปิดอยู่", value: String(summary?.totalOpen ?? all.length), delta: "ทั้งหมดในระบบ", deltaStyle: "color:#197A45;", icon: <Icon name="list" color="#C2410C" />, iconBg: "background:#FFF1E6;" },
    { label: "รอคุณอนุมัติ", value: String(pending.length), delta: "ต้องดำเนินการ", deltaStyle: "color:#C2410C;", icon: <Icon name="approvals" color="#C2410C" />, iconBg: "background:#FFF1E6;" },
    { label: "กำลังพัฒนา / ทดสอบ", value: String(devCount), delta: "อยู่ใน workflow", deltaStyle: "color:#8A8F97;", icon: <Icon name="reports" color="#2456C7" />, iconBg: "background:#EAF1FF;" },
    { label: "Deploy แล้ว", value: String(summary?.deployed ?? 0), delta: "สำเร็จแล้ว", deltaStyle: "color:#197A45;", icon: <Icon name="dashboard" color="#197A45" />, iconBg: "background:#E7F7EE;" },
  ];

  const daily = summary?.daily ?? [];
  const maxV = Math.max(1, ...daily.map((d) => d.opened));

  const byType = summary?.byType ?? [];
  const totalOpen = byType.reduce((a, b) => a + b.count, 0) || 1;
  const segColors: Record<string, string> = { CHANGE_REQUEST: "#F97316", ISSUE: "#E53935", NEW_REQUIREMENT: "#3B6FE0" };
  const typeLabel: Record<string, string> = { CHANGE_REQUEST: "Change Request", ISSUE: "Issue Ticket", NEW_REQUIREMENT: "New Requirement" };
  let acc = 0;
  const segs: string[] = [];
  for (const b of byType) {
    const start = (acc / totalOpen) * 360;
    acc += b.count;
    segs.push(`${segColors[b.type] ?? "#ccc"} ${start}deg ${(acc / totalOpen) * 360}deg`);
  }
  const donutStyle = segs.length ? `background:conic-gradient(${segs.join(",")});` : "background:#F1F2F4;";

  const recentItems = all.slice(0, 5);

  return (
    <>
      <div style={css("display:grid;grid-template-columns:repeat(4,1fr);gap:18px;")}>
        {stats.map((s, i) => (
          <div key={i} style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:18px 20px;")}>
            <div style={css("display:flex;align-items:center;justify-content:space-between;")}>
              <span style={css("font-size:13.5px;color:#6A6F77;font-weight:500;")}>{s.label}</span>
              <span style={css(`width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;${s.iconBg}`)}>{s.icon}</span>
            </div>
            <div style={css("font-size:30px;font-weight:700;margin-top:12px;letter-spacing:-.5px;")}>{s.value}</div>
            <div style={css(`font-size:12.5px;margin-top:5px;${s.deltaStyle}`)}>{s.delta}</div>
          </div>
        ))}
      </div>

      <div style={css("display:grid;grid-template-columns:1.7fr 1fr;gap:18px;margin-top:18px;")}>
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:22px 24px;")}>
          <div style={css("font-size:15.5px;font-weight:600;")}>งานที่เปิดรายวัน</div>
          <div style={css("font-size:12.5px;color:#A0A4AC;margin-top:2px;")}>7 วันล่าสุด</div>
          <div style={css("display:flex;align-items:flex-end;gap:18px;height:210px;padding-top:24px;")}>
            {daily.map((d, i) => (
              <div key={i} style={css("flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;height:100%;justify-content:flex-end;")}>
                <div title={`เปิด ${d.opened}`} style={css(`width:18px;border-radius:5px 5px 0 0;background:linear-gradient(180deg,#FB923C,#F97316);height:${Math.round((d.opened / maxV) * 100)}%;min-height:3px;`)} />
                <span style={css("font-size:11px;color:#A0A4AC;")}>{d.date.slice(5)}</span>
              </div>
            ))}
            {daily.length === 0 && <span style={css("color:#A0A4AC;font-size:13px;margin:auto;")}>ยังไม่มีข้อมูล</span>}
          </div>
        </div>

        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:22px 24px;")}>
          <div style={css("font-size:15.5px;font-weight:600;")}>สัดส่วนตามประเภท</div>
          <div style={css("font-size:12.5px;color:#A0A4AC;margin-top:2px;")}>งานที่เปิดอยู่ทั้งหมด</div>
          <div style={css("display:flex;align-items:center;justify-content:center;margin:18px 0 10px;")}>
            <div style={css(`width:158px;height:158px;border-radius:50%;${donutStyle}display:flex;align-items:center;justify-content:center;`)}>
              <div style={css("width:104px;height:104px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;")}>
                <span style={css("font-size:26px;font-weight:700;")}>{byType.reduce((a, b) => a + b.count, 0)}</span>
                <span style={css("font-size:11.5px;color:#A0A4AC;")}>งานทั้งหมด</span>
              </div>
            </div>
          </div>
          <div style={css("display:flex;flex-direction:column;gap:9px;margin-top:8px;")}>
            {byType.map((b, i) => (
              <div key={i} style={css("display:flex;align-items:center;gap:10px;font-size:13px;")}>
                <span style={css(`width:10px;height:10px;border-radius:3px;background:${segColors[b.type] ?? "#ccc"};`)} />
                <span style={css("flex:1;color:#44444A;")}>{typeLabel[b.type] ?? b.type}</span>
                <span style={css("font-weight:600;")}>{b.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={css("display:grid;grid-template-columns:1.7fr 1fr;gap:18px;margin-top:18px;")}>
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:6px 0 8px;")}>
          <div style={css("display:flex;align-items:center;justify-content:space-between;padding:16px 24px 12px;")}>
            <div style={css("font-size:15.5px;font-weight:600;")}>งานล่าสุด</div>
            <a onClick={goList} style={css("font-size:13px;color:#EA580C;font-weight:500;cursor:pointer;")}>ดูทั้งหมด →</a>
          </div>
          {recentItems.map((it) => (
            <div key={it.id} onClick={() => openItem(it.id)} style={css("display:flex;align-items:center;gap:14px;padding:11px 24px;cursor:pointer;border-top:1px solid #F2F3F5;")}>
              <span style={css("font-family:'IBM Plex Mono',monospace;font-size:12px;color:#8A8F97;width:118px;flex-shrink:0;")}>{it.refNo}</span>
              <span style={css("flex:1;font-size:14px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}>{it.title}</span>
              <span style={css(it.priorityStyle)}>{it.priorityLabel}</span>
              <span style={css(it.statusStyle)}>{it.statusLabel}</span>
            </div>
          ))}
          {recentItems.length === 0 && <div style={css("padding:24px;text-align:center;color:#A0A4AC;font-size:13px;border-top:1px solid #F2F3F5;")}>ยังไม่มีงาน</div>}
        </div>

        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:18px 22px;")}>
          <div style={css("display:flex;align-items:center;justify-content:space-between;")}>
            <div style={css("font-size:15.5px;font-weight:600;")}>รอคุณอนุมัติ</div>
            <span style={css("background:#FFF1E6;color:#C2410C;font-size:12px;font-weight:600;padding:3px 9px;border-radius:20px;")}>{pending.length}</span>
          </div>
          <div style={css("display:flex;flex-direction:column;gap:11px;margin-top:16px;")}>
            {pending.slice(0, 3).map((p) => (
              <div key={p.id} onClick={() => openItem(p.id)} style={css("border:1px solid #EFF0F2;border-radius:11px;padding:13px 14px;cursor:pointer;")}>
                <div style={css("display:flex;align-items:center;gap:8px;")}>
                  <span style={css("font-family:'IBM Plex Mono',monospace;font-size:11.5px;color:#8A8F97;")}>{p.refNo}</span>
                  <span style={css(p.priorityStyle)}>{p.priorityLabel}</span>
                </div>
                <div style={css("font-size:13.5px;font-weight:500;margin-top:7px;line-height:1.45;")}>{p.title}</div>
                <div style={css("font-size:12px;color:#A0A4AC;margin-top:7px;")}>ขอโดย {p.requester} · {p.created}</div>
              </div>
            ))}
            {pending.length === 0 && <div style={css("padding:14px;text-align:center;color:#A0A4AC;font-size:13px;")}>ไม่มีงานรออนุมัติ</div>}
          </div>
          <button onClick={goApprovals} style={css("width:100%;margin-top:14px;height:40px;border:1.5px solid #FFD0A8;color:#C2410C;background:#FFF7ED;border-radius:10px;font-size:13.5px;font-weight:600;")}>ไปหน้าอนุมัติทั้งหมด</button>
        </div>
      </div>
    </>
  );
}

// ===================== WORK ITEMS LIST =====================
function WorkItemsList({
  all,
  typeFilter,
  setTypeFilter,
  openItem,
  searchQ,
}: {
  all: MappedItem[];
  typeFilter: ItemType | "all";
  setTypeFilter: (t: ItemType | "all") => void;
  openItem: (id: string) => void;
  searchQ: string;
}) {
  const typeTabsDefs: [ItemType | "all", string][] = [["all", "ทั้งหมด"], ["CR", "CR"], ["Issue", "Issue"], ["Requirement", "Requirement"]];
  const byType = typeFilter === "all" ? all : all.filter((x) => x.type === typeFilter);
  const listItems = searchQ
    ? byType.filter(
        (x) =>
          x.refNo.toLowerCase().includes(searchQ) ||
          x.title.toLowerCase().includes(searchQ) ||
          (x.description?.toLowerCase().includes(searchQ) ?? false),
      )
    : byType;
  const cols = "128px 1fr 130px 110px 130px 150px 130px";

  return (
    <>
      <div style={css("display:flex;align-items:center;gap:10px;margin-bottom:18px;flex-wrap:wrap;")}>
        <div style={css("display:flex;background:#fff;border:1px solid #ECECEF;border-radius:11px;padding:4px;gap:3px;")}>
          {typeTabsDefs.map(([k, l]) => {
            const active = typeFilter === k;
            const count = k === "all" ? all.length : all.filter((x) => x.type === k).length;
            return (
              <button key={k} onClick={() => setTypeFilter(k)} style={css(`display:flex;align-items:center;gap:7px;padding:8px 15px;border-radius:8px;font-size:13.5px;font-weight:600;color:${active ? "#fff" : "#6A6F77"};background:${active ? "#F97316" : "transparent"};`)}>
                {l}<span style={css(`font-size:11px;font-weight:700;padding:1px 7px;border-radius:10px;background:${active ? "rgba(255,255,255,.25)" : "#F1F2F4"};color:${active ? "#fff" : "#8A8F97"};`)}>{count}</span>
              </button>
            );
          })}
        </div>
        <div style={css("flex:1;")} />
        {searchQ && (
          <div style={css("font-size:13px;color:#6A6F77;")}>
            ผลลัพธ์สำหรับ <strong style={css("color:#1A1A1E;")}>&ldquo;{searchQ}&rdquo;</strong> — {listItems.length} รายการ
          </div>
        )}
      </div>

      <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;overflow:hidden;")}>
        <div style={css(`display:grid;grid-template-columns:${cols};padding:13px 22px;background:#FAFAFB;border-bottom:1px solid #ECECEF;font-size:12px;font-weight:600;color:#8A8F97;letter-spacing:.3px;`)}>
          <span>REF. NO</span><span>หัวข้องาน</span><span>ประเภท</span><span>ความสำคัญ</span><span>สถานะ</span><span>ผู้รับผิดชอบ</span><span>ความคืบหน้า</span>
        </div>
        {listItems.map((it) => (
          <div key={it.id} onClick={() => openItem(it.id)} style={css(`display:grid;grid-template-columns:${cols};padding:15px 22px;border-bottom:1px solid #F2F3F5;align-items:center;cursor:pointer;`)}>
            <span style={css("font-family:'IBM Plex Mono',monospace;font-size:12.5px;color:#C2410C;font-weight:500;")}>{it.refNo}</span>
            <span style={css("font-size:14px;font-weight:500;padding-right:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}>{it.title}</span>
            <span><span style={css("display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:#44444A;")}><span style={css(`width:8px;height:8px;border-radius:50%;${it.typeDotStyle}`)} />{it.typeAbbrLabel}</span></span>
            <span><span style={css(it.priorityStyle)}>{it.priorityLabel}</span></span>
            <span><span style={css(it.statusStyle)}>{it.statusLabel}</span></span>
            <span style={css("display:flex;align-items:center;gap:8px;")}><span style={css("width:26px;height:26px;border-radius:50%;background:#F1F2F4;color:#6A6F77;font-size:11px;font-weight:600;display:flex;align-items:center;justify-content:center;flex-shrink:0;")}>{it.assigneeInitial}</span><span style={css("font-size:12.5px;color:#44444A;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}>{it.assignee}</span></span>
            <span><span style={css("display:block;height:6px;border-radius:6px;background:#F1F2F4;overflow:hidden;")}><span style={css(it.progressStyle)} /></span><span style={css("font-size:11px;color:#A0A4AC;margin-top:5px;display:block;")}>{it.progressLabel}</span></span>
          </div>
        ))}
        {listItems.length === 0 && <div style={css("padding:40px;text-align:center;color:#A0A4AC;font-size:14px;")}>ยังไม่มีงานในหมวดนี้</div>}
        <div style={css("display:flex;align-items:center;justify-content:space-between;padding:14px 22px;font-size:13px;color:#8A8F97;")}>
          <span>แสดง {listItems.length} จาก {all.length} รายการ</span>
        </div>
      </div>
    </>
  );
}

// ===================== WORK ITEM DETAIL =====================
function WorkItemDetail({
  detail,
  goList,
  openTransition,
}: {
  detail: ApiWorkItem | null;
  goList: () => void;
  openTransition: () => void;
}) {
  if (!detail) {
    return <div style={css("padding:40px;text-align:center;color:#A0A4AC;font-size:14px;")}>กำลังโหลด…</div>;
  }
  const item = mapApiItem(detail);
  const curStep = STATUS_LABELS.indexOf(item.status as (typeof STATUS_LABELS)[number]);
  const logByStatus = new Map((detail.statusLogs ?? []).map((l) => [STATUS_VIEW[l.toStatus], l]));
  const attachments = detail.attachments ?? [];
  const tagChip = (bg: string, color: string) => chip(bg, color).replace("font-size:12px", "font-size:11px").replace("padding:4px 11px", "padding:2px 9px");
  const advanceLabel = curStep < 5 ? `เซ็นและไปขั้น ${STATUS_LABELS[curStep + 1]}` : "เสร็จสมบูรณ์";

  return (
    <>
      <a onClick={goList} style={css("display:inline-flex;align-items:center;gap:7px;font-size:13.5px;color:#6A6F77;cursor:pointer;margin-bottom:16px;font-weight:500;")}>‹ กลับไปรายการงาน</a>
      <div style={css("display:flex;align-items:flex-start;gap:16px;margin-bottom:20px;")}>
        <div style={css("flex:1;")}>
          <div style={css("display:flex;align-items:center;gap:11px;flex-wrap:wrap;")}>
            <span style={css("font-family:'IBM Plex Mono',monospace;font-size:14px;color:#C2410C;font-weight:600;")}>{item.refNo}</span>
            <span style={css(item.typeBadgeStyle)}>{item.typeLabel}</span>
            <span style={css(item.priorityStyle)}>{item.priorityLabel}</span>
            <span style={css(item.statusStyle)}>{item.statusLabel}</span>
          </div>
          <h1 style={css("font-size:23px;font-weight:600;margin-top:11px;line-height:1.3;")}>{item.title}</h1>
        </div>
      </div>

      <div style={css("display:grid;grid-template-columns:1.6fr 1fr;gap:18px;align-items:start;")}>
        <div style={css("display:flex;flex-direction:column;gap:18px;")}>
          <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:22px 24px;")}>
            <div style={css("font-size:13px;font-weight:600;color:#8A8F97;letter-spacing:.3px;margin-bottom:10px;")}>รายละเอียด</div>
            <p style={css("font-size:14.5px;line-height:1.75;color:#44444A;")}>{item.description}</p>
            <div style={css("display:grid;grid-template-columns:1fr 1fr;gap:18px 28px;margin-top:22px;padding-top:20px;border-top:1px solid #F2F3F5;")}>
              <div><div style={css("font-size:12px;color:#A0A4AC;margin-bottom:5px;")}>ระบบงาน</div><div style={css("font-size:14px;font-weight:500;")}>{detail.system?.name ?? "—"}</div></div>
              <div><div style={css("font-size:12px;color:#A0A4AC;margin-bottom:5px;")}>ผู้รับผิดชอบ</div><div style={css("font-size:14px;font-weight:500;")}>{item.assignee}</div></div>
              <div><div style={css("font-size:12px;color:#A0A4AC;margin-bottom:5px;")}>ผู้ขอเปิดงาน</div><div style={css("font-size:14px;font-weight:500;")}>{item.requester}</div></div>
              <div><div style={css("font-size:12px;color:#A0A4AC;margin-bottom:5px;")}>กำหนดเสร็จ</div><div style={css("font-size:14px;font-weight:500;")}>{item.due}</div></div>
            </div>
          </div>

          <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:22px 24px;")}>
            <div style={css("font-size:13px;font-weight:600;color:#8A8F97;letter-spacing:.3px;margin-bottom:14px;")}>เอกสารแนบ ({attachments.length})</div>
            <div style={css("display:flex;flex-direction:column;gap:10px;")}>
              {attachments.map((a) => (
                <div key={a.id} style={css("display:flex;align-items:center;gap:13px;border:1px solid #EFF0F2;border-radius:11px;padding:12px 15px;")}>
                  <span style={css("width:36px;height:42px;border-radius:7px;background:#E5484D;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;font-family:'IBM Plex Mono',monospace;flex-shrink:0;")}>{a.fileName.split(".").pop()?.slice(0, 3).toUpperCase()}</span>
                  <div style={css("flex:1;min-width:0;")}><div style={css("font-size:13.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}>{a.fileName}</div><div style={css("font-size:12px;color:#A0A4AC;margin-top:2px;")}>{Math.round(a.sizeBytes / 1024)} KB · {fmtDate(a.createdAt)}</div></div>
                </div>
              ))}
              {attachments.length === 0 && <div style={css("font-size:13px;color:#A0A4AC;")}>ยังไม่มีเอกสารแนบ</div>}
            </div>
          </div>
        </div>

        {/* TIMELINE */}
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:22px 24px;")}>
          <div style={css("display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;")}>
            <div style={css("font-size:15px;font-weight:600;")}>Status Workflow</div>
            <span style={css("font-size:12px;color:#A0A4AC;")}>{item.progressLabel}</span>
          </div>
          <div style={css("font-size:12.5px;color:#A0A4AC;margin-bottom:18px;")}>Request → Approve → StartDev → QATest → CodeReview → Deploy</div>
          <div style={css("display:flex;flex-direction:column;")}>
            {STATUS_LABELS.map((st, i) => {
              const done = i < curStep;
              const current = i === curStep;
              const isLast = i === STATUS_LABELS.length - 1;
              const dotStyle = `width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;${done ? "background:#27A45F;color:#fff;" : current ? "background:#F97316;color:#fff;box-shadow:0 0 0 4px #FFE2C7;" : "background:#F1F2F4;color:#A0A4AC;"}`;
              const tag = done ? "เสร็จแล้ว" : current ? "กำลังดำเนินการ" : "รอดำเนินการ";
              const tagStyle = tagChip(done ? "#E7F7EE" : current ? "#FFF1E6" : "#F1F2F4", done ? "#197A45" : current ? "#C2410C" : "#9AA0A8");
              const log = logByStatus.get(st);
              return (
                <div key={st} style={css("display:flex;gap:14px;")}>
                  <div style={css("display:flex;flex-direction:column;align-items:center;")}>
                    <span style={css(dotStyle)}>{done ? "✓" : String(i + 1)}</span>
                    {!isLast && <span style={css(`width:2px;flex:1;min-height:26px;background:${done ? "#27A45F" : "#ECECEF"};`)} />}
                  </div>
                  <div style={css("padding-bottom:18px;flex:1;min-width:0;")}>
                    <div style={css("display:flex;align-items:center;gap:8px;")}>
                      <span style={css(`font-size:14px;font-weight:600;${done || current ? "color:#1A1A1E;" : "color:#A0A4AC;"}`)}>{st}</span>
                      <span style={css(tagStyle)}>{tag}</span>
                    </div>
                    {done && log && (
                      <div style={css("font-size:12.5px;color:#8A8F97;margin-top:5px;")}>{log.actor?.name ?? "—"} · {fmtDate(log.createdAt)}</div>
                    )}
                    {current && (
                      <div style={css("margin-top:10px;background:#FFF7ED;border:1px solid #FFE2C7;border-radius:11px;padding:13px 14px;")}>
                        <div style={css("font-size:12.5px;color:#9A5B2A;margin-bottom:10px;")}>ขั้นตอนปัจจุบัน — ดำเนินการแล้วเซ็นเพื่อไปขั้นถัดไป</div>
                        {item.status !== "Approve" && (
                          <button onClick={openTransition} style={css("width:100%;height:38px;background:#F97316;color:#fff;border-radius:9px;font-size:13.5px;font-weight:600;")}>{advanceLabel}</button>
                        )}
                        {item.status === "Approve" && (
                          <div style={css("font-size:12px;color:#9A5B2A;")}>รอการอนุมัติ — ดำเนินการที่หน้า “รออนุมัติ”</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

// ===================== NEW WORK ITEM =====================
function NewWorkItem({
  systems,
  goList,
  submit,
  busy,
}: {
  systems: ApiSystem[];
  goList: () => void;
  submit: (payload: Record<string, unknown>) => void;
  busy: boolean;
}) {
  const [type, setType] = useState<"CHANGE_REQUEST" | "ISSUE" | "NEW_REQUIREMENT">("CHANGE_REQUEST");
  const [refNo, setRefNo] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("MEDIUM");
  const [systemId, setSystemId] = useState("");
  const [dueDate, setDueDate] = useState("");

  const typeChoiceDefs: { key: typeof type; abbr: string; label: string; desc: string; dot: string }[] = [
    { key: "CHANGE_REQUEST", abbr: "CR", label: "Change Request", desc: "ขอเปลี่ยนแปลงระบบที่มีอยู่", dot: "#F97316" },
    { key: "ISSUE", abbr: "ISS", label: "Issue Ticket", desc: "แจ้งปัญหา / ข้อผิดพลาด", dot: "#E53935" },
    { key: "NEW_REQUIREMENT", abbr: "REQ", label: "New Requirement", desc: "ความต้องการใหม่ของระบบ", dot: "#3B6FE0" },
  ];

  const canSubmit = refNo.trim() && title.trim() && description.trim() && systemId && !busy;
  const onSubmit = () => {
    if (!canSubmit) return;
    submit({
      refNo: refNo.trim(),
      type,
      title,
      description,
      systemId,
      severity,
      ...(dueDate ? { dueDate } : {}),
    });
  };

  return (
    <>
      <a onClick={goList} style={css("display:inline-flex;align-items:center;gap:7px;font-size:13.5px;color:#6A6F77;cursor:pointer;margin-bottom:16px;font-weight:500;")}>‹ ยกเลิก</a>
      <div style={css("max-width:820px;")}>
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:26px 28px;")}>
          <div style={css("font-size:13px;font-weight:600;color:#8A8F97;letter-spacing:.3px;margin-bottom:13px;")}>เลือกประเภทงาน</div>
          <div style={css("display:grid;grid-template-columns:repeat(3,1fr);gap:13px;")}>
            {typeChoiceDefs.map((c) => {
              const active = c.key === type;
              return (
                <button key={c.key} onClick={() => setType(c.key)} style={css(`text-align:left;border:1.8px solid ${active ? "#F97316" : "#ECECEF"};background:${active ? "#FFF7ED" : "#fff"};border-radius:13px;padding:16px;cursor:pointer;`)}>
                  <span style={css("display:flex;align-items:center;justify-content:space-between;")}><span style={css(`width:30px;height:30px;border-radius:8px;background:${c.dot};display:flex;align-items:center;justify-content:center;font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:11px;color:#fff;`)}>{c.abbr}</span><span style={css(`width:20px;height:20px;border-radius:50%;border:2px solid ${active ? "#F97316" : "#D8DAE0"};display:inline-block;${active ? "box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 10px #F97316;" : ""}`)} /></span>
                  <span style={css("display:block;font-size:14.5px;font-weight:600;margin-top:13px;")}>{c.label}</span>
                  <span style={css("display:block;font-size:12px;color:#8A8F97;margin-top:4px;line-height:1.4;")}>{c.desc}</span>
                </button>
              );
            })}
          </div>

          <div style={css("display:grid;grid-template-columns:1fr 1fr;gap:18px 22px;margin-top:26px;")}>
            <div style={css("grid-column:span 2;")}>
              <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>ระบบงาน <span style={css("color:#E53935;")}>*</span></label>
              <select value={systemId} onChange={(e) => setSystemId(e.target.value)} style={css("width:100%;height:44px;border:1.5px solid #E6E7EB;border-radius:10px;padding:0 12px;font-size:14px;background:#fff;color:#1A1A1E;")}>
                <option value="">— เลือกระบบ —</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div style={css("grid-column:span 2;")}>
              <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>เลขที่เอกสารอ้างอิง <span style={css("color:#E53935;")}>*</span></label>
              <input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="เช่น CR-2026-0001" style={css("width:100%;height:44px;border:1.5px solid #E6E7EB;border-radius:10px;padding:0 14px;font-size:14px;font-family:'IBM Plex Mono',monospace;")} />
            </div>
            <div style={css("grid-column:span 2;")}>
              <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>หัวข้องาน <span style={css("color:#E53935;")}>*</span></label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="สรุปสั้น ๆ ว่าต้องการอะไร" style={css("width:100%;height:44px;border:1.5px solid #E6E7EB;border-radius:10px;padding:0 14px;font-size:14px;")} />
            </div>
            <div style={css("grid-column:span 2;")}>
              <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>รายละเอียด <span style={css("color:#E53935;")}>*</span></label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="อธิบายความต้องการ ขอบเขต และผลลัพธ์ที่คาดหวัง" style={css("width:100%;height:110px;border:1.5px solid #E6E7EB;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.6;resize:vertical;")} />
            </div>
            <div>
              <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>ความสำคัญ</label>
              <select value={severity} onChange={(e) => setSeverity(e.target.value)} style={css("width:100%;height:44px;border:1.5px solid #E6E7EB;border-radius:10px;padding:0 12px;font-size:14px;background:#fff;color:#1A1A1E;")}>
                <option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>กำหนดเสร็จ</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={css("width:100%;height:44px;border:1.5px solid #E6E7EB;border-radius:10px;padding:0 12px;font-size:14px;color:#1A1A1E;")} />
            </div>
          </div>

          <div style={css("display:flex;justify-content:flex-end;gap:11px;margin-top:26px;padding-top:22px;border-top:1px solid #F2F3F5;")}>
            <button onClick={goList} style={css("height:44px;padding:0 22px;border:1.5px solid #ECECEF;background:#fff;border-radius:10px;font-size:14.5px;font-weight:500;color:#44444A;")}>ยกเลิก</button>
            <button onClick={onSubmit} disabled={!canSubmit} style={css(`height:44px;padding:0 26px;background:#F97316;color:#fff;border-radius:10px;font-size:14.5px;font-weight:600;box-shadow:0 4px 12px rgba(249,115,22,.3);${!canSubmit ? "opacity:.5;cursor:not-allowed;" : ""}`)}>{busy ? "กำลังบันทึก…" : "เปิดงาน & ส่งอนุมัติ"}</button>
          </div>
        </div>
      </div>
    </>
  );
}

// ===================== APPROVALS =====================
function Approvals({
  items,
  openSig,
}: {
  items: MappedItem[];
  openSig: (action: ModalAction, id: string) => void;
}) {
  return (
    <div style={css("display:flex;flex-direction:column;gap:15px;max-width:920px;")}>
      {items.length === 0 && (
        <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:56px;text-align:center;")}>
          <div style={css("width:60px;height:60px;border-radius:50%;background:#E9F8EF;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;")}><span style={css("width:18px;height:11px;border-left:3px solid #197A45;border-bottom:3px solid #197A45;transform:rotate(-45deg);margin-top:-4px;")} /></div>
          <div style={css("font-size:17px;font-weight:600;")}>ไม่มีงานรออนุมัติ</div>
          <div style={css("font-size:14px;color:#A0A4AC;margin-top:6px;")}>คุณดำเนินการครบทุกรายการแล้ว เยี่ยมมาก!</div>
        </div>
      )}
      {items.map((ap) => (
        <div key={ap.id} style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:22px 24px;animation:popIn .25s ease;")}>
          <div style={css("display:flex;align-items:flex-start;gap:16px;")}>
            <div style={css("flex:1;min-width:0;")}>
              <div style={css("display:flex;align-items:center;gap:10px;flex-wrap:wrap;")}>
                <span style={css("font-family:'IBM Plex Mono',monospace;font-size:13px;color:#C2410C;font-weight:600;")}>{ap.refNo}</span>
                <span style={css(ap.typeBadgeStyle)}>{ap.typeLabel}</span>
                <span style={css(ap.priorityStyle)}>{ap.priorityLabel}</span>
              </div>
              <div style={css("font-size:16px;font-weight:600;margin-top:9px;")}>{ap.title}</div>
              <p style={css("font-size:13.5px;color:#6A6F77;line-height:1.65;margin-top:8px;max-width:560px;")}>{ap.description}</p>
              <div style={css("display:flex;gap:26px;margin-top:14px;")}>
                <div><div style={css("font-size:11.5px;color:#A0A4AC;")}>ผู้ขอ</div><div style={css("font-size:13.5px;font-weight:500;margin-top:2px;")}>{ap.requester}</div></div>
                <div><div style={css("font-size:11.5px;color:#A0A4AC;")}>วันที่ขอ</div><div style={css("font-size:13.5px;font-weight:500;margin-top:2px;")}>{ap.created}</div></div>
              </div>
            </div>
            <div style={css("width:230px;flex-shrink:0;border-left:1px solid #F2F3F5;padding-left:22px;")}>
              <div style={css("font-size:12px;color:#8A8F97;font-weight:500;margin-bottom:8px;")}>การอนุมัติ</div>
              <div style={css("display:flex;flex-direction:column;gap:9px;")}>
                <button onClick={() => openSig("approve", ap.id)} style={css("height:42px;background:#197A45;color:#fff;border-radius:10px;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:7px;")}><span style={css("width:11px;height:7px;border-left:2.4px solid #fff;border-bottom:2.4px solid #fff;transform:rotate(-45deg);margin-top:-3px;")} />อนุมัติ (เซ็น)</button>
                <button onClick={() => openSig("reject", ap.id)} style={css("height:42px;border:1.5px solid #F3C7C7;color:#C62828;background:#fff;border-radius:10px;font-size:14px;font-weight:600;")}>ไม่อนุมัติ</button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ===================== REPORTS =====================
function Reports({ report, pendingCount }: { report: ReportData | null; pendingCount: number }) {
  const typeLabel: Record<string, string> = { CHANGE_REQUEST: "Change Request", ISSUE: "Issue Ticket", NEW_REQUIREMENT: "New Requirement" };
  const typeDot: Record<string, string> = { CHANGE_REQUEST: "#F97316", ISSUE: "#E53935", NEW_REQUIREMENT: "#3B6FE0" };
  const rows = report?.rows ?? [];
  const cols = "1.4fr 90px 90px 90px 90px";
  const stats = [
    { label: "งานทั้งหมด", value: String(report?.total ?? 0) },
    { label: "รอดำเนินการ", value: String(pendingCount) },
    { label: "Deploy แล้ว", value: String(rows.reduce((a, r) => a + r.deploy, 0)) },
    { label: "กำลังพัฒนา", value: String(rows.reduce((a, r) => a + r.dev, 0)) },
  ];
  return (
    <>
      <div style={css("display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-bottom:18px;")}>
        {stats.map((r, i) => (
          <div key={i} style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;padding:18px 20px;")}>
            <div style={css("font-size:13px;color:#6A6F77;font-weight:500;")}>{r.label}</div>
            <div style={css("font-size:28px;font-weight:700;margin-top:8px;")}>{r.value}</div>
          </div>
        ))}
      </div>
      <div style={css("background:#fff;border:1px solid #ECECEF;border-radius:15px;overflow:hidden;")}>
        <div style={css("padding:17px 22px;border-bottom:1px solid #ECECEF;font-size:15.5px;font-weight:600;")}>สรุปตามประเภทงาน</div>
        <div style={css(`display:grid;grid-template-columns:${cols};padding:12px 22px;background:#FAFAFB;border-bottom:1px solid #ECECEF;font-size:12px;font-weight:600;color:#8A8F97;`)}>
          <span>ประเภท</span><span style={css("text-align:center;")}>เปิด</span><span style={css("text-align:center;")}>กำลังทำ</span><span style={css("text-align:center;")}>รออนุมัติ</span><span style={css("text-align:center;")}>Deploy</span>
        </div>
        {rows.map((row, i) => (
          <div key={i} style={css(`display:grid;grid-template-columns:${cols};padding:15px 22px;border-bottom:1px solid #F2F3F5;align-items:center;font-size:14px;`)}>
            <span style={css("display:flex;align-items:center;gap:9px;font-weight:500;")}><span style={css(`width:9px;height:9px;border-radius:50%;background:${typeDot[row.type] ?? "#ccc"};`)} />{typeLabel[row.type] ?? row.type}</span>
            <span style={css("text-align:center;font-weight:600;")}>{row.open}</span>
            <span style={css("text-align:center;color:#44444A;")}>{row.dev}</span>
            <span style={css("text-align:center;color:#44444A;")}>{row.pending}</span>
            <span style={css("text-align:center;color:#197A45;font-weight:600;")}>{row.deploy}</span>
          </div>
        ))}
        {rows.length === 0 && <div style={css("padding:40px;text-align:center;color:#A0A4AC;font-size:14px;")}>ยังไม่มีข้อมูล</div>}
      </div>
    </>
  );
}

// ===================== SIGNATURE / CONFIRM MODAL =====================
function SignatureModal({
  modal,
  item,
  sigDrawn,
  rejectReason,
  onRejectReason,
  setSigCanvas,
  clearSig,
  closeModal,
  confirmModal,
  busy,
}: {
  modal: ModalState;
  item: MappedItem | null;
  sigDrawn: boolean;
  rejectReason: string;
  onRejectReason: (v: string) => void;
  setSigCanvas: (node: HTMLCanvasElement | null) => void;
  clearSig: () => void;
  closeModal: () => void;
  confirmModal: () => void;
  busy: boolean;
}) {
  const sign = modal.action !== "reject";
  const titleMap = { approve: "อนุมัติงาน", reject: "ไม่อนุมัติงาน", transition: "ยืนยันเปลี่ยนสถานะ" };
  const confLabel = { approve: "ยืนยันอนุมัติ", reject: "ยืนยันไม่อนุมัติ", transition: "ยืนยัน & ไปขั้นถัดไป" };
  const confColor = { approve: "#197A45", reject: "#C62828", transition: "#F97316" };
  const iconBg = { approve: "#E7F7EE", reject: "#FDECEC", transition: "#FFF1E6" }[modal.action];
  const iconColor = { approve: "#197A45", reject: "#C62828", transition: "#C2410C" }[modal.action];
  const sym = { approve: "✓", reject: "✕", transition: "→" }[modal.action];
  const disabled = busy || (sign ? !sigDrawn : !rejectReason.trim());

  let subtitle: string;
  if (modal.action === "transition" && item) {
    const nxt = nextDisplay(item.status);
    subtitle = nxt ? `${item.status} → ${nxt}` : "เสร็จสมบูรณ์";
  } else {
    subtitle = modal.action === "approve" ? "ลงนามเพื่ออนุมัติงานนี้" : modal.action === "reject" ? "ระบุเหตุผลที่ไม่อนุมัติ" : "ลงนามเพื่อยืนยัน";
  }

  return (
    <div onClick={closeModal} style={css("position:fixed;inset:0;background:rgba(26,26,30,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:24px;")}>
      <div onClick={(e) => e.stopPropagation()} style={css("background:#fff;border-radius:18px;width:100%;max-width:560px;box-shadow:0 24px 64px rgba(0,0,0,.28);animation:popIn .2s ease;overflow:hidden;")}>
        <div style={css("padding:20px 24px;border-bottom:1px solid #F2F3F5;display:flex;align-items:center;gap:13px;")}>
          <span style={css(`width:42px;height:42px;border-radius:12px;background:${iconBg};color:${iconColor};display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;flex-shrink:0;`)}>{sym}</span>
          <div style={css("flex:1;min-width:0;")}>
            <div style={css("font-size:17px;font-weight:600;")}>{titleMap[modal.action]}</div>
            <div style={css("font-size:13px;color:#A0A4AC;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;")}><span style={css("font-family:'IBM Plex Mono',monospace;color:#C2410C;")}>{item?.refNo ?? ""}</span> · {item?.title ?? ""}</div>
          </div>
          <button onClick={closeModal} style={css("width:34px;height:34px;border-radius:9px;color:#8A8F97;font-size:16px;flex-shrink:0;")}>✕</button>
        </div>
        <div style={css("padding:22px 24px;")}>
          <div style={css("font-size:13.5px;color:#6A6F77;margin-bottom:14px;")}>{subtitle}</div>
          {sign && (
            <>
              <div style={css("font-size:13px;font-weight:500;color:#44444A;margin-bottom:8px;")}>ลงลายเซ็นเพื่อยืนยัน <span style={css("color:#E53935;")}>*</span></div>
              <div style={css("border:1.5px solid #E6E7EB;border-radius:12px;background:#FAFAFB;position:relative;overflow:hidden;")}>
                <canvas ref={setSigCanvas} width={508} height={156} style={css("width:100%;height:156px;display:block;cursor:crosshair;touch-action:none;")} />
                <span style={css("position:absolute;left:20px;right:20px;bottom:30px;border-bottom:1px dashed #D8DAE0;pointer-events:none;")} />
                {!sigDrawn && <span style={css("position:absolute;left:0;right:0;top:50%;transform:translateY(-55%);text-align:center;color:#C9CDD4;font-size:14.5px;pointer-events:none;font-style:italic;")}>เซ็นลายเซ็นด้วยเมาส์หรือนิ้วที่นี่</span>}
                <button onClick={clearSig} style={css("position:absolute;top:11px;right:13px;font-size:12px;color:#8A8F97;padding:5px 11px;border-radius:8px;background:#fff;border:1px solid #ECECEF;")}>ล้าง</button>
              </div>
            </>
          )}
          {modal.action === "reject" && (
            <>
              <div style={css("font-size:13px;font-weight:500;color:#44444A;margin-bottom:8px;")}>เหตุผลที่ไม่อนุมัติ <span style={css("color:#E53935;")}>*</span></div>
              <textarea value={rejectReason} onChange={(e) => onRejectReason(e.target.value)} placeholder="ระบุเหตุผลเพื่อแจ้งกลับผู้ขอเปิดงาน…" style={css("width:100%;height:108px;border:1.5px solid #E6E7EB;border-radius:11px;padding:12px 14px;font-size:14px;line-height:1.6;resize:vertical;")} />
            </>
          )}
        </div>
        <div style={css("padding:16px 24px;border-top:1px solid #F2F3F5;display:flex;align-items:center;justify-content:space-between;gap:11px;")}>
          <span style={css("font-size:12px;color:#A0A4AC;display:flex;align-items:center;gap:7px;")}><span style={css("width:13px;height:13px;border-radius:50%;border:1.6px solid #A0A4AC;display:inline-flex;align-items:center;justify-content:center;font-size:9px;flex-shrink:0;")}>i</span>บันทึก log อัตโนมัติพร้อม timestamp</span>
          <div style={css("display:flex;gap:11px;")}>
            <button onClick={closeModal} style={css("height:44px;padding:0 20px;border:1.5px solid #ECECEF;background:#fff;border-radius:10px;font-size:14.5px;font-weight:500;color:#44444A;")}>ยกเลิก</button>
            <button onClick={confirmModal} disabled={disabled} style={css(`height:44px;padding:0 22px;border-radius:10px;font-size:14.5px;font-weight:600;color:#fff;border:none;background:${confColor[modal.action]};${disabled ? "opacity:.45;cursor:not-allowed;" : "cursor:pointer;"}`)}>{busy ? "กำลังบันทึก…" : confLabel[modal.action]}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
