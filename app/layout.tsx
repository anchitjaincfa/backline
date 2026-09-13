import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Backline — the safety net behind your AI receptionist",
    template: "%s · Backline",
  },
  description:
    "When your AI phone bot drops a call, Backline catches it, scores it, and tells a human exactly how to win it back.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
