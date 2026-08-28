"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ActivateIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/rank");
  }, [router]);
  return null;
}
