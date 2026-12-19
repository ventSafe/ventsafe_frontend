"use client";

import { useAuth } from "@/hooks/useAuth";
import { SanctuaryUI } from "@/components/chat/SanctuaryUI";
import { ClinicUI } from "@/components/chat/ClinicUI";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function ChatPageContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get("student");
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) return null;

  const isCounsellor = user?.role === "counselor";

  return (
    <main className="min-h-screen">
      {isCounsellor ? (
        <ClinicUI initialStudentId={initialStudentId} />
      ) : (
        <SanctuaryUI />
      )}
    </main>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ventsafe-background flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-ventsafe-border border-t-ventsafe-navy rounded-full animate-spin" />
        </div>
      }
    >
      <ChatPageContent />
    </Suspense>
  );
}
