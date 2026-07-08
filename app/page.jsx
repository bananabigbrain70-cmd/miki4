"use client";

import { useEffect, useRef, useState } from "react";

const RESTAURANT = {
  name: "Bosphorus Lounge",
  email: "bananabigbrain70@gmail.com",
  phone: "+389 70 000 000",
  address: "Add the real Bosphorus Lounge address here",
  maxGuests: 30,
  minGuests: 1,
  menu: [
    "Meze platter",
    "Chicken shish",
    "Adana kebab",
    "Mixed grill",
    "Seafood plate",
    "Turkish tea",
    "Coffee",
    "Mocktails",
    "Baklava"
  ],
  hours: "Monday to Thursday 12 PM–11 PM, Friday and Saturday 12 PM–12 AM, Sunday 12 PM–11 PM"
};

const START_REPLIES = ["Reserve a table", "View menu", "Opening hours", "Location"];

const emptyBooking = {
  name: "",
  contact: "",
  guests: "",
  date: "",
  time: "",
  notes: ""
};

function clean(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function isNo(value) {
  return /^(no|no thanks|none|nothing|cancel|stop)$/i.test(clean(value));
}

function isRestart(value) {
  return /\b(restart|start over|reset)\b/i.test(clean(value));
}

function isBack(value) {
  return /\b(go back|back|change|edit|different|wrong|update)\b/i.test(clean(value));
}

function validName(value) {
  return /^[a-zA-ZÀ-ž\s.'-]{2,80}$/.test(clean(value));
}

function validContact(value) {
  const text = clean(value);
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text);
  const phone = /^[+]?[0-9\s().-]{7,24}$/.test(text);
  return email || phone;
}

function validGuests(value) {
  const number = Number.parseInt(String(value).replace(/\D/g, ""), 10);
  return !Number.isNaN(number) && number >= RESTAURANT.minGuests && number <= RESTAURANT.maxGuests;
}

function validDate(value) {
  const text = clean(value);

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
  const text = clean(value).toLowerCase();
  const twelveHour = /^([1-9]|1[0-2])(:[0-5][0-9])?\s?(am|pm)$/;
  const twentyFourHour = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return twelveHour.test(text) || twentyFourHour.test(text);
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function makeMessage(role, text, replies = []) {
  return {
    id: `${Date.now()}-${Math.random()}`,
    role,
    text,
    replies,
    time: timeNow()
  };
}

function editStepFromText(text) {
  if (/name/i.test(text)) return "name";
  if (/contact|phone|email/i.test(text)) return "contact";
  if (/guest|people|person/i.test(text)) return "guests";
  if (/date|day/i.test(text)) return "date";
  if (/time|hour/i.test(text)) return "time";
  if (/note|request|allergy|seat|birthday/i.test(text)) return "notes";
  return null;
}

function previousStep(step) {
  if (step === "contact") return "name";
  if (step === "guests") return "contact";
  if (step === "date") return "guests";
  if (step === "time") return "date";
  if (step === "notes") return "time";
  if (step === "confirm") return "notes";
  return "start";
}

function promptFor(step) {
  if (step === "name") return ["What name should the reservation be under?", ["Go back"]];
  if (step === "contact") return ["What phone number or email should we use for confirmation?", ["Go back"]];
  if (step === "guests") return ["How many guests will be dining?", ["2", "3", "4", "5", "Go back"]];
  if (step === "date") return ["What date would you like? Use a real date like 2026-07-12, 12 July, or Friday 12 July.", ["Go back"]];
  if (step === "time") return ["What time would you prefer? Use 7:30 PM or 19:30.", ["6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM", "Go back"]];
  if (step === "notes") return ["Any special requests? For example: birthday, window seat, allergies, or type no.", ["No", "Go back"]];
  return [`Welcome to ${RESTAURANT.name}! What would you like to do?`, START_REPLIES];
}

function confirmationText(booking) {
  return (
    "Please confirm the reservation:\n\n" +
    `Name: ${booking.name}\n` +
    `Contact: ${booking.contact}\n` +
    `Guests: ${booking.guests}\n` +
    `Date: ${booking.date}\n` +
    `Time: ${booking.time}\n` +
    `Notes: ${booking.notes || "No special requests"}\n\n` +
    "Should I send this to the restaurant?"
  );
}

function Bubble({ message }) {
  return (
    <div className={`message-row ${message.role === "user" ? "user-row" : "bot-row"}`}>
      <div className={`bubble ${message.role === "user" ? "user-bubble" : "bot-bubble"}`}>
        <p>{message.text}</p>
        <span>{message.time}</span>
      </div>
    </div>
  );
}

function Summary({ booking, status }) {
  return (
    <div className="summary">
      <h3>Reservation status: {status}</h3>
      <div><b>Name:</b> {booking.name || "—"}</div>
      <div><b>Contact:</b> {booking.contact || "—"}</div>
      <div><b>Guests:</b> {booking.guests || "—"}</div>
      <div><b>Date:</b> {booking.date || "—"}</div>
      <div><b>Time:</b> {booking.time || "—"}</div>
      <div><b>Notes:</b> {booking.notes || "—"}</div>
    </div>
  );
}

export default function Page() {
  const [step, setStep] = useState("start");
  const [booking, setBooking] = useState(emptyBooking);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("Not sent");
  const [sending, setSending] = useState(false);
  const [replies, setReplies] = useState(START_REPLIES);
  const [messages, setMessages] = useState([
    makeMessage(
      "bot",
      `Welcome to ${RESTAURANT.name}! I can help with reservations, menu questions, opening hours, and customer enquiries.\n\nWhat would you like to do?`,
      START_REPLIES
    )
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function bot(text, newReplies = []) {
    setMessages((current) => [...current, makeMessage("bot", text, newReplies)]);
    setReplies(newReplies);
  }

  function user(text) {
    setMessages((current) => [...current, makeMessage("user", text)]);
  }

  function reset() {
    setStep("start");
    setBooking(emptyBooking);
    setInput("");
    setStatus("Not sent");
    setSending(false);
    setReplies(START_REPLIES);
    setMessages([
      makeMessage(
        "bot",
        `Welcome to ${RESTAURANT.name}! I can help with reservations, menu questions, opening hours, and customer enquiries.\n\nWhat would you like to do?`,
        START_REPLIES
      )
    ]);
  }

  async function sendReservation(finalBooking) {
    setSending(true);
    setStatus("Sending...");

    try {
      const response = await fetch("/api/reservation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ booking: finalBooking })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not send reservation.");
      }

      setStatus("Sent");
      bot("Done — the reservation request was sent to the restaurant email. Staff should contact the customer to confirm availability.", ["Restart"]);
    } catch (error) {
      setStatus("Failed");
      bot(`The details were collected, but the email failed to send: ${error.message}`, [
        "Confirm booking",
        "Change contact",
        "Restart"
      ]);
    } finally {
      setSending(false);
    }
  }

  function handle(text) {
    const value = clean(text);
    if (!value || sending) return;

    user(value);
    setInput("");

    if (isRestart(value)) {
      reset();
      return;
    }

    if (isBack(value)) {
      const editStep = editStepFromText(value);
      const nextStep = editStep || previousStep(step);
      const [question, quick] = promptFor(nextStep);
      setStep(nextStep);
      bot(`Sure — let's update that.\n\n${question}`, quick);
      return;
    }

    if (step === "start") {
      if (/menu/i.test(value) || value === "View menu") {
        bot(`Menu highlights:\n\n${RESTAURANT.menu.join("\n")}\n\nWould you like to reserve a table?`, [
          "Reserve a table",
          "No thanks"
        ]);
        return;
      }

      if (/hour|open|closing/i.test(value) || value === "Opening hours") {
        bot(`${RESTAURANT.hours}\n\nWould you like to reserve a table?`, ["Reserve a table", "No thanks"]);
        return;
      }

      if (/location|address|where/i.test(value) || value === "Location") {
        bot(`${RESTAURANT.address}\n\nWould you like to reserve a table?`, ["Reserve a table", "No thanks"]);
        return;
      }

      if (isNo(value)) {
        bot("No problem. You can ask about the menu, opening hours, location, or start a reservation anytime.", START_REPLIES);
        return;
      }

      setStep("name");
      bot(`Great — I can help request a table at ${RESTAURANT.name}.\n\nWhat name should the reservation be under?`, ["Go back"]);
      return;
    }

    if (step === "name") {
      if (!validName(value)) {
        bot("Please enter a real name using letters, for example: Arben Aliu.", ["Go back"]);
        return;
      }
      const nextBooking = { ...booking, name: value };
      setBooking(nextBooking);
      setStep("contact");
      bot(`Thanks, ${value}. What phone number or email should we use for confirmation?`, ["Go back"]);
      return;
    }

    if (step === "contact") {
      if (!validContact(value)) {
        bot("Please enter a valid phone number or email address, or type go back.", ["Go back"]);
        return;
      }
      const nextBooking = { ...booking, contact: value };
      setBooking(nextBooking);
      setStep("guests");
      bot("How many guests will be dining?", ["2", "3", "4", "5", "Go back"]);
      return;
    }

    if (step === "guests") {
      if (!validGuests(value)) {
        bot(`Please enter a valid guest number from ${RESTAURANT.minGuests} to ${RESTAURANT.maxGuests}.`, [
          "2",
          "3",
          "4",
          "5",
          "Go back"
        ]);
        return;
      }
      const nextBooking = { ...booking, guests: value };
      setBooking(nextBooking);
      setStep("date");
      bot("What date would you like? Use a real date like 2026-07-12, 12 July, or Friday 12 July.", ["Go back"]);
      return;
    }

    if (step === "date") {
      if (!validDate(value)) {
        bot("That doesn't look like a real date. Try 2026-07-12, 12 July, or Friday 12 July.", ["Go back"]);
        return;
      }
      const nextBooking = { ...booking, date: value };
      setBooking(nextBooking);
      setStep("time");
      bot("What time would you prefer? Use 7:30 PM or 19:30.", [
        "6:00 PM",
        "7:00 PM",
        "8:00 PM",
        "9:00 PM",
        "Go back"
      ]);
      return;
    }

    if (step === "time") {
      if (!validTime(value)) {
        bot("Please enter a valid time, for example: 7:30 PM or 19:30.", [
          "6:00 PM",
          "7:00 PM",
          "8:00 PM",
          "9:00 PM",
          "Go back"
        ]);
        return;
      }
      const nextBooking = { ...booking, time: value };
      setBooking(nextBooking);
      setStep("notes");
      bot("Any special requests? For example: birthday, window seat, allergies, or type no.", ["No", "Go back"]);
      return;
    }

    if (step === "notes") {
      const nextBooking = { ...booking, notes: isNo(value) ? "No special requests" : value };
      setBooking(nextBooking);
      setStep("confirm");
      bot(confirmationText(nextBooking), [
        "Confirm booking",
        "Change date",
        "Change time",
        "Change guests",
        "Change contact",
        "Restart"
      ]);
      return;
    }

    if (step === "confirm") {
      if (/yes|confirm|send|looks good|book/i.test(value)) {
        setStep("sent");
        bot("Perfect. Your reservation request is complete. I’m sending it to the restaurant now.", []);
        sendReservation(booking);
        return;
      }

      if (isNo(value)) {
        bot("No problem. What would you like to change?", [
          "Change name",
          "Change contact",
          "Change guests",
          "Change date",
          "Change time",
          "Change notes"
        ]);
        return;
      }

      bot("Please confirm the booking or choose what you want to change.", [
        "Confirm booking",
        "Change date",
        "Change time",
        "Change guests",
        "Change contact",
        "Restart"
      ]);
    }
  }

  function submit(event) {
    event.preventDefault();
    handle(input);
  }

  return (
    <main>
      <nav className="nav">
        <div className="brand">Bosphorus Lounge</div>
        <a href="#chat">Test chatbot</a>
      </nav>

      <section className="hero">
        <div className="copy">
          <div className="pill">Production-ready Next.js + Vercel chatbot</div>
          <h1>Bosphorus Lounge AI Receptionist</h1>
          <p>
            A smart restaurant assistant that answers questions, collects reservations, validates customer details,
            lets guests go back or change answers, and sends booking requests to email automatically.
          </p>
          <a className="cta" href="#chat">Try it now</a>
        </div>

        <div className="chat" id="chat">
          <div className="chat-header">
            <div>
              <h2>AI Receptionist</h2>
              <p>Online now · instant replies</p>
            </div>
            <button onClick={reset}>Restart</button>
          </div>

          <div className="messages">
            {messages.map((message) => (
              <Bubble key={message.id} message={message} />
            ))}
            {sending && <div className="typing">Sending reservation...</div>}
            <div ref={bottomRef} />
          </div>

          <div className="replies">
            {replies.map((reply) => (
              <button key={reply} onClick={() => handle(reply)} disabled={sending}>
                {reply}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="form">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your answer..."
              disabled={sending}
            />
            <button disabled={sending || !input.trim()}>Send</button>
          </form>

          <Summary booking={booking} status={status} />
        </div>
      </section>

      <section className="features">
        <div>
          <h3>Smart flow</h3>
          <p>Customers can type go back, change time, change date, no, or restart.</p>
        </div>
        <div>
          <h3>Validation</h3>
          <p>The bot blocks invalid names, contacts, dates, times, and guest counts.</p>
        </div>
        <div>
          <h3>Email automation</h3>
          <p>The backend sends the confirmed reservation to the restaurant email.</p>
        </div>
      </section>
    </main>
  );
}
