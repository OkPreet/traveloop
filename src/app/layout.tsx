import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "next-auth/react";

export const metadata: Metadata = {
  title: "Travelloop — Plan Your Perfect Journey",
  description: "Create, manage, and share multi-city itineraries with ease. Budget tracking, activity discovery, and beautiful trip timelines.",
  keywords: "travel planner, itinerary, trip planning, travel app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
