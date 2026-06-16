"use client";

import { useState } from "react";
import { css } from "@/lib/css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email) return;
    setLoading(true);
    setError(null);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      // Always show success — never reveal whether the email exists.
      setSent(true);
    } catch {
      setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={css("min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F9FAFB;padding:24px;")}>
      <div style={css("width:100%;max-width:400px;background:#fff;border:1px solid #E6E7EB;border-radius:16px;padding:40px 36px;")}>
        <div style={css("display:flex;align-items:center;gap:12px;margin-bottom:28px;")}>
          <div style={css("width:40px;height:40px;border-radius:11px;background:#F97316;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:18px;font-family:'IBM Plex Mono',monospace;")}>F</div>
          <span style={css("font-weight:600;font-size:16px;")}>FSD Management</span>
        </div>

        {sent ? (
          <div>
            <div style={css("font-size:22px;font-weight:600;margin-bottom:12px;")}>ตรวจสอบอีเมลของคุณ</div>
            <p style={css("color:#6A6F77;font-size:15px;line-height:1.6;")}>
              หากอีเมลนี้มีในระบบ คุณจะได้รับลิงก์รีเซ็ตรหัสผ่านภายในไม่กี่นาที
            </p>
            <p style={css("color:#9CA3AF;font-size:13px;margin-top:16px;")}>ลิงก์จะหมดอายุใน 1 ชั่วโมง</p>
            <a href="/" style={css("display:block;margin-top:28px;text-align:center;color:#F97316;font-size:14px;font-weight:500;")}>← กลับหน้าเข้าสู่ระบบ</a>
          </div>
        ) : (
          <div>
            <div style={css("font-size:22px;font-weight:600;margin-bottom:8px;")}>ลืมรหัสผ่าน</div>
            <p style={css("color:#6A6F77;font-size:14px;margin-bottom:28px;")}>กรอกอีเมลที่ลงทะเบียนไว้ ระบบจะส่งลิงก์รีเซ็ตรหัสผ่านให้</p>

            <label style={css("display:block;font-size:13px;font-weight:500;color:#44444A;margin-bottom:7px;")}>อีเมล</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="you@company.co.th"
              style={css("width:100%;height:48px;border:1.5px solid #E6E7EB;border-radius:11px;padding:0 14px;font-size:15px;color:#1A1A1E;background:#FAFAFB;box-sizing:border-box;")}
            />

            {error && (
              <div style={css("margin-top:12px;padding:10px 14px;background:#FDECEC;border:1px solid #F3C7C7;border-radius:9px;font-size:13px;color:#C62828;")}>{error}</div>
            )}

            <button
              onClick={submit}
              disabled={loading || !email}
              style={css(`width:100%;height:50px;margin-top:20px;background:#F97316;color:#fff;border-radius:11px;font-size:15px;font-weight:600;box-shadow:0 4px 12px rgba(249,115,22,.28);${loading || !email ? "opacity:.6;" : ""}`)}
            >
              {loading ? "กำลังส่ง…" : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
            </button>

            <a href="/" style={css("display:block;margin-top:20px;text-align:center;color:#6A6F77;font-size:14px;")}>← กลับหน้าเข้าสู่ระบบ</a>
          </div>
        )}
      </div>
    </div>
  );
}
