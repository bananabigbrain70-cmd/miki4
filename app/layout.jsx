import "./globals.css";

export const metadata = {
  title: "Bosphorus Lounge AI Receptionist",
  description: "AI reservation chatbot for Bosphorus Lounge"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
