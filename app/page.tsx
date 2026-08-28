"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { defaultProfile, useHasHydrated, useStore } from "@/lib/store";

export default function OnboardPage() {
  const router = useRouter();
  const savedProfile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const [form, setForm] = useState(defaultProfile);
  const hydrated = useHasHydrated();

  useEffect(() => {
    if (hydrated && savedProfile) setForm(savedProfile);
  }, [hydrated, savedProfile]);

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile(form);
    router.push("/connect");
  };

  if (!hydrated) return null;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight mb-1">
        Let’s find your place.
      </h1>
      <p className="text-[#6b6b6b] mb-8">
        Tell us about your move. We’ll use it to draft outreach that sounds
        like you.
      </p>

      <form onSubmit={submit} className="card space-y-5">
        <div>
          <label className="label">Your name</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="Eric Salim"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Destination city</label>
            <input
              className="input"
              value={form.destinationCity}
              onChange={(e) => update("destinationCity", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Work location (neighborhood)</label>
            <input
              className="input"
              value={form.workLocation}
              onChange={(e) => update("workLocation", e.target.value)}
              placeholder="SoMa"
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Budget (monthly, USD)</label>
          <div className="flex items-center gap-3">
            <input
              className="input"
              type="number"
              min={0}
              value={form.budgetMin}
              onChange={(e) => update("budgetMin", Number(e.target.value))}
              required
            />
            <span className="text-[#6b6b6b] text-sm">to</span>
            <input
              className="input"
              type="number"
              min={0}
              value={form.budgetMax}
              onChange={(e) => update("budgetMax", Number(e.target.value))}
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Move-in date</label>
          <input
            className="input"
            type="date"
            value={form.moveInDate}
            onChange={(e) => update("moveInDate", e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label">Anything else? (optional)</label>
          <textarea
            className="input min-h-[80px]"
            value={form.preferences}
            onChange={(e) => update("preferences", e.target.value)}
            placeholder="Prefer walkable, near BART, cat-friendly…"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" className="btn-primary">
            Continue →
          </button>
        </div>
      </form>
    </div>
  );
}
