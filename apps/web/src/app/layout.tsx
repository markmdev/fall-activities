import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { ProfileSync } from "@/components/ProfileSync";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fall Activities",
  description: "Discover and plan your fall activities",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className="font-sans antialiased">
          <ProfileSync />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
