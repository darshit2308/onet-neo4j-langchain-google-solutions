"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState } from "react";

import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";
import { Button, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

export function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setLoading(true);
        setError(null);
        try {
          await login({ email, password });
          router.push(searchParams.get("callbackUrl") || "/chat");
        } catch {
          setError("We couldn’t sign you in with those credentials.");
        } finally {
          setLoading(false);
        }
      }}
    >
      <div>
        <label htmlFor="login-email" className="mb-2 block text-sm text-muted">
          Email
        </label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-2 block text-sm text-muted">
          Password
        </label>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <Button className="w-full" type="submit" disabled={loading}>
        {loading ? "Signing in..." : "Sign in"}
      </Button>
      <GoogleOAuthButton />
    </form>
  );
}
