"use client";

import { useRouter } from "next/navigation";

import { GoogleLogin } from "@react-oauth/google";

import { useAuth } from "@/hooks/useAuth";

export function GoogleOAuthButton() {
  const { loginWithGoogle } = useAuth();
  const router = useRouter();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!clientId) {
    return (
      <button
        type="button"
        disabled
        className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-muted"
      >
        Google OAuth not configured
      </button>
    );
  }

  return (
    <div className="flex justify-center rounded-2xl border border-white/10 bg-white p-1">
      <GoogleLogin
        theme="outline"
        size="large"
        width="100%"
        text="continue_with"
        onSuccess={async (credentialResponse) => {
          if (!credentialResponse.credential) return;
          await loginWithGoogle(credentialResponse.credential);
          router.push("/chat");
        }}
        onError={() => undefined}
      />
    </div>
  );
}

