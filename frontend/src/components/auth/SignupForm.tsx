"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

const levels = [
  { label: "weak", color: "bg-red-400" },
  { label: "fair", color: "bg-orange-400" },
  { label: "good", color: "bg-amber-300" },
  { label: "strong", color: "bg-emerald-400" }
];

function scorePassword(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
}

export function SignupForm() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const passwordScore = useMemo(() => scorePassword(password), [password]);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        if (password !== confirmPassword) {
          setError("Passwords do not match.");
          return;
        }
        if (!accepted) {
          setError("You need to accept the terms to continue.");
          return;
        }

        setLoading(true);
        try {
          await register({ name, email, password });
          router.push("/chat");
        } catch {
          setError("We couldn’t create your account just yet.");
        } finally {
          setLoading(false);
        }
      }}
    >
      <div>
        <label htmlFor="signup-name" className="mb-2 block text-sm text-muted">
          Full Name
        </label>
        <Input id="signup-name" value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <div>
        <label htmlFor="signup-email" className="mb-2 block text-sm text-muted">
          Email
        </label>
        <Input
          id="signup-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="signup-password" className="mb-2 block text-sm text-muted">
          Password
        </label>
        <Input
          id="signup-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-4 gap-2">
            {levels.map((level, index) => (
              <div
                key={level.label}
                className={`h-2 rounded-full ${
                  index < passwordScore ? level.color : "bg-white/10"
                }`}
              />
            ))}
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">
            Strength: {levels[Math.max(passwordScore - 1, 0)]?.label || "weak"}
          </p>
        </div>
      </div>
      <div>
        <label htmlFor="signup-confirm" className="mb-2 block text-sm text-muted">
          Confirm Password
        </label>
        <Input
          id="signup-confirm"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
      </div>
      <label className="flex items-center gap-3 text-sm text-muted">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(event) => setAccepted(event.target.checked)}
          className="h-4 w-4 rounded border-white/20 bg-transparent"
        />
        I agree to the terms of service and privacy policy.
      </label>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <Button className="w-full" type="submit" disabled={loading}>
        {loading ? "Creating account..." : "Create Account"}
      </Button>
      <GoogleOAuthButton />
    </form>
  );
}
