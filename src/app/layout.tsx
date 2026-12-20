import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Doorstep",
  description: "Bookings and income for small businesses.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
