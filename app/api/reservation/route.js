import { Resend } from "resend";
import { z } from "zod";

const bookingSchema = z.object({
  name: z.string().min(2).max(80),
  contact: z.string().min(7).max(100),
  guests: z.string().min(1).max(10),
  date: z.string().min(3).max(80),
  time: z.string().min(3).max(30),
  notes: z.string().max(500).optional()
});

const bodySchema = z.object({
  booking: bookingSchema
});

function validName(value) {
  return /^[a-zA-ZÀ-ž\s.'-]{2,80}$/.test(String(value || "").trim());
}

function validContact(value) {
  const text = String(value || "").trim();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);
  const phone = /^[+]?[0-9\s().-]{7,24}$/.test(text);
  return email || phone;
}

function validGuests(value) {
  const number = Number.parseInt(String(value).replace(/\D/g, ""), 10);
  return !Number.isNaN(number) && number >= 1 && number <= 30;
}

function validDate(value) {
  const text = String(value || "").trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return !Number.isNaN(date.getTime()) && date >= today;
  }

  const months =
    "jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december";

  const written = new RegExp(
    `(\\b\\d{1,2}\\b.*\\b(${months})\\b)|(\\b(${months})\\b.*\\b\\d{1,2}\\b)`,
    "i"
  );

  const weekday =
    /\b(mon|monday|tue|tuesday|wed|wednesday|thu|thursday|fri|friday|sat|saturday|sun|sunday)\b/i;

  return written.test(text) || (weekday.test(text) && text.length >= 6);
}

function validTime(value) {
  const text = String(value || "").trim().toLowerCase();
  const twelveHour = /^([1-9]|1[0-2])(:[0-5][0-9])?\s?(am|pm)$/;
  const twentyFourHour = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return twelveHour.test(text) || twentyFourHour.test(text);
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (match) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[match];
  });
}

function emailHtml(booking) {
  return `
    <div style="font-family:Arial,sans-serif;color:#1f2937;line-height:1.5">
      <h2 style="color:#3b2415">New Bosphorus Lounge Reservation Request</h2>
      <p>A customer submitted a reservation request through the AI receptionist.</p>
      <table style="border-collapse:collapse;width:100%;max-width:650px">
        <tr>
          <td style="border:1px solid #ddd;padding:8px"><strong>Name</strong></td>
          <td style="border:1px solid #ddd;padding:8px">${escapeHtml(booking.name)}</td>
        </tr>
        <tr>
          <td style="border:1px solid #ddd;padding:8px"><strong>Contact</strong></td>
          <td style="border:1px solid #ddd;padding:8px">${escapeHtml(booking.contact)}</td>
        </tr>
        <tr>
          <td style="border:1px solid #ddd;padding:8px"><strong>Guests</strong></td>
          <td style="border:1px solid #ddd;padding:8px">${escapeHtml(booking.guests)}</td>
        </tr>
        <tr>
          <td style="border:1px solid #ddd;padding:8px"><strong>Date</strong></td>
          <td style="border:1px solid #ddd;padding:8px">${escapeHtml(booking.date)}</td>
        </tr>
        <tr>
          <td style="border:1px solid #ddd;padding:8px"><strong>Time</strong></td>
          <td style="border:1px solid #ddd;padding:8px">${escapeHtml(booking.time)}</td>
        </tr>
        <tr>
          <td style="border:1px solid #ddd;padding:8px"><strong>Notes</strong></td>
          <td style="border:1px solid #ddd;padding:8px">${escapeHtml(booking.notes || "No special requests")}</td>
        </tr>
      </table>
      <p>Please contact the customer to confirm the booking.</p>
    </div>
  `;
}

export async function POST(request) {
  try {
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);

    if (!parsed.success) {
      return Response.json({ ok: false, message: "Invalid request body." }, { status: 400 });
    }

    const booking = parsed.data.booking;

    if (!validName(booking.name)) {
      return Response.json({ ok: false, message: "Invalid name." }, { status: 400 });
    }

    if (!validContact(booking.contact)) {
      return Response.json({ ok: false, message: "Invalid contact." }, { status: 400 });
    }

    if (!validGuests(booking.guests)) {
      return Response.json({ ok: false, message: "Invalid guest count." }, { status: 400 });
    }

    if (!validDate(booking.date)) {
      return Response.json({ ok: false, message: "Invalid date." }, { status: 400 });
    }

    if (!validTime(booking.time)) {
      return Response.json({ ok: false, message: "Invalid time." }, { status: 400 });
    }

    if (!process.env.RESEND_API_KEY) {
      return Response.json({ ok: false, message: "Missing RESEND_API_KEY." }, { status: 500 });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);

    const result = await resend.emails.send({
      from: process.env.FROM_EMAIL || "Bosphorus Lounge <onboarding@resend.dev>",
      to: process.env.OWNER_EMAIL || "bananabigbrain70@gmail.com",
      subject: "New Bosphorus Lounge Reservation Request",
      html: emailHtml(booking),
      reply_to: booking.contact.includes("@") ? booking.contact : undefined
    });

    return Response.json({
      ok: true,
      message: "Reservation sent successfully.",
      id: result?.data?.id || null
    });
  } catch (error) {
    return Response.json(
      { ok: false, message: error.message || "Unexpected server error." },
      { status: 500 }
    );
  }
}
