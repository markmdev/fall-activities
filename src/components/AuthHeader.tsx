"use client";

import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export default function AuthHeader() {
  const { isSignedIn } = useUser();

  return (
    <header className="absolute top-0 left-0 right-0 z-20 p-6">
      <div className="flex justify-between items-center">
        <div className="text-white font-bold text-xl">
          {/* Fall Activities */}
        </div>
        
        <div className="flex items-center gap-4">
          {isSignedIn ? (
            <UserButton 
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8"
                }
              }}
            />
          ) : (
            <div className="flex gap-2">
              <SignInButton mode="modal">
                <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button className="bg-white text-black hover:bg-white/90">
                  Sign Up
                </Button>
              </SignUpButton>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
