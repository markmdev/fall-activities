import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { ProfileSync } from "@/components/ProfileSync";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fall Activities",
  description: "Discover and plan your fall activities",
};

const rawClerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const fallbackClerkPublishableKey =
  "pk_test_ZmFsbGJhY2stMTIzLmNsZXJrLmFjY291bnRzLmRldiQ=";
const clerkPublishableKey =
  rawClerkPublishableKey ?? fallbackClerkPublishableKey;
const hasRealClerkKey = Boolean(rawClerkPublishableKey);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const appShell = (
    <html lang="en">
      <body className="font-sans antialiased">
        {hasRealClerkKey ? <ProfileSync /> : null}
        {children}
      </body>
    </html>
  );

  if (!hasRealClerkKey && process.env.NODE_ENV !== "production") {
    console.warn(
      "Clerk publishable key missing; using stub key for offline build compatibility.",
    );
  }

  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      {appShell}
    </ClerkProvider>
  );
}
