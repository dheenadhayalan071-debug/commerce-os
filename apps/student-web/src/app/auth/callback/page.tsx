"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Completing secure sign-in…");

  useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      router.replace("/dashboard");
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) finish();
    });

    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) finish();
    });

    const timer = setTimeout(() => {
      setMessage("We couldn't complete sign-in. Redirecting…");
      setTimeout(() => router.replace("/"), 1200);
    }, 6000);

    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="card flex items-center gap-3 px-5 py-4">
        <Loader2 className="h-4 w-4 animate-spin text-brand" />
        <p className="text-sm font-medium text-ink-soft">{message}</p>
      </div>
    </div>
  );
}
