import nodemailer from "nodemailer";

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST ?? "localhost",
    port: Number(process.env.EMAIL_PORT ?? 587),
    secure: process.env.EMAIL_SECURE === "true",
    auth:
      process.env.EMAIL_USER
        ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        : undefined,
  });
}

export const emailService = {
  async sendPasswordReset(to: string, token: string) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?token=${token}`;
    const from = process.env.EMAIL_FROM ?? "no-reply@company.co.th";

    const transport = createTransport();
    await transport.sendMail({
      from,
      to,
      subject: "รีเซ็ตรหัสผ่าน — FSD Management System",
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px 24px;border:1px solid #e5e7eb;border-radius:12px;">
          <h2 style="color:#EA580C;margin:0 0 16px;">รีเซ็ตรหัสผ่าน</h2>
          <p style="color:#374151;line-height:1.6;">คุณได้ขอรีเซ็ตรหัสผ่านสำหรับระบบ <strong>FSD Management System</strong></p>
          <p style="color:#374151;line-height:1.6;">คลิกปุ่มด้านล่างเพื่อตั้งรหัสผ่านใหม่ ลิงก์นี้มีอายุ <strong>1 ชั่วโมง</strong></p>
          <a href="${resetUrl}" style="display:inline-block;margin:24px 0;padding:12px 28px;background:#F97316;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">ตั้งรหัสผ่านใหม่</a>
          <p style="color:#9ca3af;font-size:13px;line-height:1.6;">หากคุณไม่ได้ขอรีเซ็ตรหัสผ่าน ไม่ต้องดำเนินการใดๆ</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
          <p style="color:#d1d5db;font-size:12px;">ลิงก์จะหมดอายุในอีก 1 ชั่วโมง — ${resetUrl}</p>
        </div>
      `,
    });
  },
};
