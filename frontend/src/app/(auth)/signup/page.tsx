import Link from "next/link";

import { SignupForm } from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold text-foreground">Create your account</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Start with a profile, upload your resume, and let CareerForge chart the path.
      </p>
      <div className="mt-8">
        <SignupForm />
      </div>
      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-accent hover:text-accent/80">
          Sign in
        </Link>
      </p>
    </div>
  );
}
