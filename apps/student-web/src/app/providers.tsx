"use client";

import { StudentProvider } from "@/lib/store";

export default function Providers({ children }: { children: React.ReactNode }) {
  return <StudentProvider>{children}</StudentProvider>;
}
