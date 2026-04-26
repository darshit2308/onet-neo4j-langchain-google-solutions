import Link from "next/link";

export default function AuthLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#09090b] text-foreground">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="auth-aurora relative hidden overflow-hidden lg:block">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.18),transparent_36%),linear-gradient(180deg,rgba(9,9,11,0)_0%,rgba(9,9,11,0.3)_100%)]" />
          <div className="relative flex h-full flex-col justify-between p-12">
            <Link href="/" className="inline-flex items-center gap-3">
              <img src="/logo.svg" alt="CareerForge AI" className="h-12 w-12 rounded-2xl" />
              <div>
                <p className="font-display text-lg font-semibold">CareerForge AI</p>
                <p className="text-sm text-muted">Your AI-Powered Career Transition Engine</p>
              </div>
            </Link>
            <div>
              <p className="font-display text-5xl font-semibold leading-tight text-white">
                Your next role is a graph away.
              </p>
              <p className="mt-6 max-w-xl text-lg leading-8 text-white/70">
                A live 15-agent system that maps your gaps, finds market proof, and turns a career pivot into a practical roadmap.
              </p>
            </div>
            <div className="relative h-72">
              <div className="absolute inset-0 rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-sm" />
              <div className="absolute left-10 top-10 h-4 w-4 animate-float rounded-full bg-violet-400" />
              <div className="absolute left-24 top-24 h-3 w-3 rounded-full bg-amber-300" />
              <div className="absolute right-16 top-14 h-4 w-4 rounded-full bg-sky-300" />
              <div className="absolute left-20 bottom-16 h-3 w-3 rounded-full bg-emerald-300" />
              <div className="absolute right-24 bottom-10 h-4 w-4 animate-float rounded-full bg-rose-300 [animation-delay:1s]" />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 280" fill="none">
                <path d="M60 200C140 120 180 160 260 120C340 80 390 90 540 40" stroke="rgba(124,58,237,0.85)" strokeWidth="3" strokeLinecap="round" />
                <path d="M80 220C180 200 260 180 340 160C420 140 470 120 520 100" stroke="rgba(251,191,36,0.35)" strokeWidth="2" strokeDasharray="8 10" />
              </svg>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-center px-6 py-10 sm:px-8">
          <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-white/5 p-8 shadow-panel backdrop-blur-xl">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
