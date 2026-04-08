import nodemailer from "nodemailer";

export function isMailNotificationEnabled() {
  return String(process.env.MAIL_ENABLED || "false").toLowerCase() === "true";
}

function toSafeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizePhoneForWhatsApp(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) {
    return "";
  }

  if (digits.startsWith("62")) {
    return digits;
  }

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }

  if (digits.startsWith("8")) {
    return `62${digits}`;
  }

  return digits;
}

function toWhatsAppLink(rawPhone) {
  const normalized = normalizePhoneForWhatsApp(rawPhone);
  if (normalized.length < 8) {
    return "";
  }
  return `https://wa.me/${normalized}`;
}

function getJakartaDateStamp(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);

  return formatted.replaceAll("-", "");
}

export function buildRegistrationTicketNumber(registrationId, dateInput = new Date()) {
  const dateStamp = getJakartaDateStamp(dateInput);
  const sequence = registrationId
    ? String(registrationId).padStart(4, "0")
    : Math.floor(1000 + Math.random() * 9000).toString();

  return `PKBM-${dateStamp}-${sequence}`;
}

function getMailTransport() {
  const configuredTransport = String(process.env.MAIL_TRANSPORT || "auto")
    .trim()
    .toLowerCase();

  if (configuredTransport === "auto") {
    return process.env.RESEND_API_KEY ? "resend" : "smtp";
  }

  if (configuredTransport !== "resend" && configuredTransport !== "smtp") {
    throw new Error(
      "Nilai MAIL_TRANSPORT tidak valid. Gunakan auto, resend, atau smtp."
    );
  }

  return configuredTransport;
}

function createSmtpTransporter() {
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;

  if (!user || !pass) {
    throw new Error(
      "Konfigurasi SMTP belum lengkap. Isi MAIL_USER dan MAIL_PASS di backend/.env."
    );
  }

  const host = process.env.MAIL_HOST;
  const port = Number(process.env.MAIL_PORT || 587);
  const secure = process.env.MAIL_SECURE === "true";
  const service = process.env.MAIL_SERVICE || "gmail";

  if (host) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass }
    });
  }

  return nodemailer.createTransport({
    service,
    auth: { user, pass }
  });
}

function getResendApiKey() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Konfigurasi Resend belum lengkap. Isi RESEND_API_KEY di backend/.env."
    );
  }
  return apiKey;
}

function getSenderAddress(mailTransport) {
  if (mailTransport === "resend") {
    return (
      process.env.RESEND_FROM_EMAIL ||
      process.env.MAIL_FROM_EMAIL ||
      process.env.MAIL_USER
    );
  }

  return process.env.MAIL_USER;
}

async function sendWithResend(message) {
  const apiKey = getResendApiKey();
  const apiBaseUrl = process.env.RESEND_API_BASE_URL || "https://api.resend.com";

  const response = await fetch(`${apiBaseUrl}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: message.from,
      to: Array.isArray(message.to) ? message.to : [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
      reply_to: message.replyTo || undefined,
      headers: message.headers || undefined
    })
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Resend API ${response.status}: ${errorBody || "unknown error"}`
    );
  }
}

function formatMailError(context, error, mailTransport) {
  if (
    mailTransport === "smtp" &&
    ["ETIMEDOUT", "ECONNECTION", "ESOCKET", "EHOSTUNREACH"].includes(
      error?.code
    )
  ) {
    return `${context}: koneksi SMTP timeout/terblokir. Coba jaringan lain atau gunakan Resend API (isi RESEND_API_KEY dan RESEND_FROM_EMAIL).`;
  }

  if (error?.code === "EAUTH") {
    return `${context}: autentikasi Gmail gagal. Pastikan MAIL_USER benar dan MAIL_PASS adalah App Password 16 karakter.`;
  }

  if (mailTransport === "resend") {
    const message = String(error?.message || "");
    if (message.includes("domain is not verified")) {
      return `${context}: domain pengirim belum diverifikasi di Resend. Verifikasi domain di dashboard Resend lalu gunakan RESEND_FROM_EMAIL dari domain tersebut.`;
    }

    if (message.includes("You can only send testing emails to your own email address")) {
      return `${context}: akun Resend masih mode testing. Saat ini hanya bisa kirim ke email akun Resend kamu sendiri. Verifikasi domain agar bisa kirim ke email admin lain.`;
    }

    return `${context}: ${error?.message || "Resend request gagal"}`;
  }

  return `${context}: ${error?.message || "unknown error"}`;
}

export async function sendRegistrationEmails(payload) {
  if (!isMailNotificationEnabled()) {
    throw new Error("MAIL_DISABLED");
  }

  const mailTransport = getMailTransport();
  const adminRecipient = process.env.MAIL_TO || "tugaskhusus793@gmail.com";
  const senderName = process.env.MAIL_FROM_NAME || "PKBM Pekayon Website";
  const senderEmail = getSenderAddress(mailTransport);
  const smtpTransporter =
    mailTransport === "smtp" ? createSmtpTransporter() : null;
  const submittedAtDate = new Date();
  const submittedAt = submittedAtDate.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta"
  });
  const ticketNumber = buildRegistrationTicketNumber(
    payload.registrationId,
    submittedAtDate
  );
  const userRecipient = payload.email;
  const adminWhatsAppLink = toWhatsAppLink(process.env.MAIL_ADMIN_WHATSAPP);
  const registrantWhatsAppLink = toWhatsAppLink(payload.phone);

  if (!senderEmail) {
    throw new Error(
      "Alamat pengirim email belum diisi. Isi MAIL_USER (SMTP) atau RESEND_FROM_EMAIL (Resend)."
    );
  }

  const adminTextBody = [
    "Yth. Admin PKBM Pekayon,",
    "",
    "Ada pendaftaran baru dari website PKBM Pekayon.",
    "",
    `No. Tiket: ${ticketNumber}`,
    `Nama: ${payload.fullName}`,
    `Email: ${payload.email}`,
    `Nomor Telp: ${payload.phone}`,
    `Program: Paket ${payload.program}`,
    `Pesan: ${payload.message || "-"}`,
    `Waktu submit: ${submittedAt}`,
    "",
    "Silakan tindak lanjuti pendaftar.",
    "Balas email ini untuk merespons pendaftar.",
    registrantWhatsAppLink
      ? `WhatsApp pendaftar: ${registrantWhatsAppLink}`
      : "WhatsApp pendaftar: tidak tersedia",
    "",
    "Terima kasih."
  ].join("\n");

  const adminHtmlBody = `
    <p>Yth. Admin PKBM Pekayon,</p>
    <p>Ada pendaftaran baru dari website PKBM Pekayon.</p>
    <h2>Detail Pendaftaran</h2>
    <p><strong>No. Tiket:</strong> ${toSafeHtml(ticketNumber)}</p>
    <p><strong>Nama:</strong> ${toSafeHtml(payload.fullName)}</p>
    <p><strong>Email:</strong> ${toSafeHtml(payload.email)}</p>
    <p><strong>Nomor Telp:</strong> ${toSafeHtml(payload.phone)}</p>
    <p><strong>Program:</strong> Paket ${toSafeHtml(payload.program)}</p>
    <p><strong>Pesan:</strong> ${toSafeHtml(payload.message || "-")}</p>
    <p><strong>Waktu submit:</strong> ${toSafeHtml(submittedAt)}</p>
    <p>Silakan tindak lanjuti pendaftar. Balas email ini untuk merespons pendaftar.</p>
    <p><strong>WhatsApp pendaftar:</strong> ${
      registrantWhatsAppLink
        ? `<a href="${toSafeHtml(registrantWhatsAppLink)}" target="_blank" rel="noopener noreferrer">${toSafeHtml(registrantWhatsAppLink)}</a>`
        : "tidak tersedia"
    }</p>
    <p>Terima kasih.</p>
  `;

  const userTextBody = [
    `Halo ${payload.fullName},`,
    "",
    "Terima kasih, pendaftaran Anda di PKBM Ristek Nusantara Jaya Cabang Pekayon sudah kami terima dengan baik.",
    "Tim admin akan meninjau data Anda dan menghubungi Anda secepatnya untuk proses lanjutan.",
    "",
    "Ringkasan pendaftaran:",
    `No. Tiket Pendaftaran: ${ticketNumber}`,
    `Nama: ${payload.fullName}`,
    `Email: ${payload.email}`,
    `Nomor Telp: ${payload.phone}`,
    `Program: Paket ${payload.program}`,
    `Pesan: ${payload.message || "-"}`,
    `Waktu submit: ${submittedAt}`,
    "",
    "Mohon simpan email ini sebagai bukti pendaftaran awal.",
    adminWhatsAppLink
      ? `Untuk bantuan cepat, balas email ini atau hubungi WhatsApp admin: ${adminWhatsAppLink}`
      : "Untuk bantuan cepat, balas email ini ke admin.",
    "",
    "Salam,",
    "Admin PKBM Pekayon"
  ].join("\n");

  const userHtmlBody = `
    <p>Halo ${toSafeHtml(payload.fullName)},</p>
    <p>Terima kasih, pendaftaran Anda di <strong>PKBM Ristek Nusantara Jaya Cabang Pekayon</strong> sudah kami terima dengan baik.</p>
    <p>Tim admin akan meninjau data Anda dan menghubungi Anda secepatnya untuk proses lanjutan.</p>
    <h3>Ringkasan pendaftaran</h3>
    <p><strong>No. Tiket Pendaftaran:</strong> ${toSafeHtml(ticketNumber)}</p>
    <p><strong>Nama:</strong> ${toSafeHtml(payload.fullName)}</p>
    <p><strong>Email:</strong> ${toSafeHtml(payload.email)}</p>
    <p><strong>Nomor Telp:</strong> ${toSafeHtml(payload.phone)}</p>
    <p><strong>Program:</strong> Paket ${toSafeHtml(payload.program)}</p>
    <p><strong>Pesan:</strong> ${toSafeHtml(payload.message || "-")}</p>
    <p><strong>Waktu submit:</strong> ${toSafeHtml(submittedAt)}</p>
    <p>Mohon simpan email ini sebagai bukti pendaftaran awal.</p>
    <p>${
      adminWhatsAppLink
        ? `Untuk bantuan cepat, balas email ini atau hubungi WhatsApp admin: <a href="${toSafeHtml(adminWhatsAppLink)}" target="_blank" rel="noopener noreferrer">${toSafeHtml(adminWhatsAppLink)}</a>`
        : "Untuk bantuan cepat, balas email ini ke admin."
    }</p>
    <p>Salam,<br/>Admin PKBM Pekayon</p>
  `;

  const sendMail = async (message) => {
    if (mailTransport === "resend") {
      await sendWithResend(message);
      return;
    }

    await smtpTransporter.sendMail(message);
  };

  try {
    await sendMail({
      from: `"${payload.fullName} via ${senderName}" <${senderEmail}>`,
      to: adminRecipient,
      replyTo: payload.email,
      headers: {
        "X-Registrant-Name": payload.fullName,
        "X-Registrant-Email": payload.email
      },
      subject: `Pendaftaran Baru PKBM - ${payload.fullName}`,
      text: adminTextBody,
      html: adminHtmlBody
    });
  } catch (error) {
    throw new Error(
      formatMailError("Gagal mengirim email pendaftaran ke admin", error, mailTransport)
    );
  }

  let userConfirmationSent = true;
  let userConfirmationError = "";

  try {
    await sendMail({
      from: `"${senderName}" <${senderEmail}>`,
      to: userRecipient,
      subject:
        process.env.MAIL_USER_CONFIRMATION_SUBJECT ||
        "Pendaftaran PKBM Pekayon Anda Sudah Kami Terima",
      text: userTextBody,
      html: userHtmlBody
    });
  } catch (error) {
    userConfirmationSent = false;
    userConfirmationError = formatMailError(
      "Email konfirmasi ke pendaftar gagal dikirim",
      error,
      mailTransport
    );
  }

  return {
    adminRecipient,
    userRecipient,
    ticketNumber,
    userConfirmationSent,
    userConfirmationError
  };
}
