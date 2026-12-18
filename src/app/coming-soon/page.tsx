"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/shared/Logo";

export default function ComingSoonRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/communities");
  }, [router]);

  return (
    <div className="min-h-screen bg-ventsafe-background flex flex-col items-center justify-center px-6">
      <div className="text-center space-y-6 max-w-md">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="text-2xl font-bold text-ventsafe-foreground">
          Communities Are Live
        </h1>
        <p className="text-sm text-ventsafe-foreground/60 leading-relaxed">
          Redirecting you to VentSafe&apos;s Topic Communities hub...
        </p>
        <Link
          href="/communities"
          className="inline-block px-6 py-2.5 bg-ventsafe-foreground text-ventsafe-background rounded-ventsafe-tiny text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          Go to Communities
        </Link>
      </div>
    </div>
  );
}
