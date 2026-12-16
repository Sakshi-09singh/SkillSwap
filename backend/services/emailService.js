import nodemailer from "nodemailer";

export function assertEmailConfigured() {
  const required = ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM", "CLIENT_URL"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Configure ${missing.join(", ")} in backend/.env to enable password reset.`);
  }
}

export async function sendPasswordResetEmail(email, resetUrl) {
  assertEmailConfigured();

  const auth = process.env.SMTP_USER && process.env.SMTP_PASS
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth,
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: "Reset your SkillSwap password",
    text: `Use this link to reset your SkillSwap password. It expires in one hour:\n\n${resetUrl}`,
    html: `<p>Use the link below to reset your SkillSwap password. It expires in one hour.</p><p><a href="${resetUrl}">Reset password</a></p>`,
  });
}
