"use client";

import { useEffect, useState } from "react";
import { css } from "@/lib/css";

export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token"));
  }, []);

  const submit = async () => {
    if (!token) return;
    if (newPassword.length < 8) {
      setError("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
      return;
    }
    if (newPassword !== confirm) {
      setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const json = (await res.json()) as { success: boolean; error?: { message: string } };
      if (!json.success) {
        setError(json.error?.message ?? "ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว");
        return;
      }
      setDone(true);
    } catch {
      setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div style={css("min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F9FAFB;")}>
        <p style={css("color:#9CA3AF;font-size:14px;")}>ลิงก์ไม่ถูกต้อง กรุณาขอลิงก์ใหม่</p>
      </div>
    );
  }

  return (
    <div style={css("min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F9FAFB;padding:24px;")}>
      <div style={css("width:100%;max-width:400px;background:#fff;border:1px solid #E6E7EB;border-radius:16px;padding:40px 36px;")}>
        <div style={css("display:flex;align-items:center;gap:12px;margin-bottom:28px;")}>
          <div style={css("width:40px;height:40px;border-radius:11px;background:#F97316;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:18px;font-family:'IBM Plex Mono',monospace;")}>F</div>
          <span style={css("font-weight:600;font-size:16px;")}>FSD Management</span>
        </div>

        {done ? (
          <div>
            <div style={css("font-size:22px;font-weight:600;margin-bottom:12px;")}>รีเซ็ตรหัสผ่านสำเร็จ</div>
            <p style={css("color:#6A6F77;font-size:15px;line-height:1.6;")}>รหัสผ่านใหม่ของคุณถูกบันทึกแล้ว</p>
            <a
              href="/"
              style={css("display:block;margin-top:28px;height:50px;line-height:50px;text-align:center;background:#F97316;color:#fff;border-radius:11px;font-size:15px;font-weight:600;text-decoration:none;")}
            >
              เข้าสู่ระบบ
            </a>
          </div>
        ) : (
          <div>
            <div style={css("font-size:22px;font-weight:600;margin-bottom:8px;")}>ตั้งรหัสผ่านใหม่</div>
            <p style={css("color:#6A6F77;font-size:14px;margin-bottom:28px;")}>กรอกรหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</p>

            <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>รหัสผ่านใหม่</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              style={css("width:100%;height:48px;border:1.5px solid #E6E7EB;border-radius:11px;padding:0 14px;font-size:15px;color:#1A1A1E;background:#FAFAFB;box-sizing:border-box;")}
            />

            <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;margin-top:16px;")}>ยืนยันรหัสผ่านใหม่</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="••••••••"
              style={css("width:100%;height:48px;border:1.5px solid #E6E7EB;border-radius:11px;padding:0 14px;font-size:15px;color:#1A1A1E;background:#FAFAFB;box-sizing:border-box;")}
            />

            {error && (
              <div style={css("margin-top:12px;padding:10px 14px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:9px;font-size:13px;color:#C62828;")}>{error}</div>
            )}

            <button
              onClick={submit}
              disabled={loading || !newPassword || !confirm}
              style={css(`width:100%;height:50px;margin-top:20px;background:#F97316;color:#fff;border-radius:11px;font-size:15px;font-weight:600;box-shadow:0 4px 12px rgba(249,115,22,.28);${loading || !newPassword || !confirm ? "opacity:.6;" : ""}`)}
            >
              {loading ? "กำลังบันทึก…" : "ตั้งรหัสผ่านใหม่"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
