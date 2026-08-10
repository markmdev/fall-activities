"use client";

import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export default function AuthHeader() {
  const { isSignedIn } = useUser();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: "" },
    { href: "/feed", label: "Feed", icon: "" },
    { href: "/generate", label: "Generate", icon: "" },
    { href: "/friends", label: "Friends", icon: "" },
    { href: "/profile", label: "Profile", icon: "" },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <header className="absolute top-0 left-0 right-0 z-20 p-4 sm:p-6">
      <div className="flex justify-between items-center">
        {/* Logo */}
        <Link
          href="/"
          className="text-white font-semibold uppercase tracking-[0.2em] text-xs sm:text-sm hover:opacity-80 transition-opacity"
        >
          fall activities
        </Link>

        {/* Desktop Navigation */}
        {isSignedIn && (
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 lg:px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive(link.href)
                    ? "bg-white/20 text-white shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="mr-1.5">{link.icon}</span>
                <span className="hidden lg:inline">{link.label}</span>
              </Link>
            ))}
          </nav>
        )}

        {/* Right side: Auth buttons or user menu */}
        <div className="flex items-center gap-3">
          {isSignedIn ? (
            <>
              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-white hover:bg-white/10 rounded-lg transition-colors"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? "×" : "≡"}
              </button>

              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-9 h-9 sm:w-10 sm:h-10",
                  },
                }}
              />
            </>
          ) : (
            <div className="flex gap-2">
              <SignInButton mode="modal">
                <Button
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20 text-sm"
                  size="sm"
                >
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button
                  className="bg-white text-black hover:bg-white/90 text-sm"
                  size="sm"
                >
                  Sign Up
                </Button>
              </SignUpButton>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isSignedIn && mobileMenuOpen && (
        <nav className="md:hidden mt-4 p-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 animate-fadeIn">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive(link.href)
                    ? "bg-white/20 text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="mr-2">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
