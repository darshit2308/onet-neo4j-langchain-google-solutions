import Link from "next/link";

import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold text-foreground">Welcome back</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Sign in to continue building your transition plan with CareerForge AI.
      </p>
      <div className="mt-8">
        <LoginForm />
      </div>
      <p className="mt-6 text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-accent hover:text-accent/80">
          Sign up
        </Link>
      </p>
    </div>
  );
}
