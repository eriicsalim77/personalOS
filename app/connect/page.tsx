"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { seedConnections } from "@/lib/seed";
import { parseLinkedInCsv } from "@/lib/csv";

export default function ConnectPage() {
  const router = useRouter();
  const setConnections = useStore((s) => s.setConnections);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const useSample = () => {
    setConnections(seedConnections);
    router.push("/rank");
  };

  const onFile = async (file: File) => {
    setError(null);
    setStatus(`Reading ${file.name}…`);
    try {
      const text = await file.text();
      const parsed = parseLinkedInCsv(text);
      if (parsed.length === 0) {
        setError("Couldn’t find any connections in that file.");
        setStatus(null);
        return;
      }
      setConnections(parsed);
      setStatus(`Imported ${parsed.length} connections.`);
      setTimeout(() => router.push("/rank"), 500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to parse CSV.");
      setStatus(null);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight mb-1">
        Bring your network in.
      </h1>
      <p className="text-[#6b6b6b] mb-8">
        Import your LinkedIn connections, or use a sample network to see how it
        works.
      </p>

      <div className="card space-y-5">
        <button
          className="btn-primary w-full py-3 text-base"
          onClick={() => fileRef.current?.click()}
        >
          Connect LinkedIn (CSV)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
        <p className="text-xs text-[#6b6b6b] -mt-2">
          Export your connections from LinkedIn → Data Privacy → Get a copy of
          your data → “Connections”.
        </p>

        <div className="flex items-center gap-3 text-xs text-[#6b6b6b]">
          <div className="flex-1 h-px bg-[#e5e5e0]" />
          <span>or</span>
          <div className="flex-1 h-px bg-[#e5e5e0]" />
        </div>

        <button
          className="btn-secondary w-full py-3 text-base"
          onClick={useSample}
        >
          Use sample network (recommended for demo)
        </button>

        {status && (
          <p className="text-sm text-[#16a34a] text-center">{status}</p>
        )}
        {error && (
          <p className="text-sm text-[#dc2626] text-center">{error}</p>
        )}
      </div>
    </div>
  );
}
