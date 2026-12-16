import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react'

const LOGO = '/jackisa-mark.png'

export function AuthShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[1.02fr_1fr]">
      <aside className="mesh-ink grain relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:p-14">
        <Image src="/images/marketing/hero-team.jpg" alt="" fill sizes="50vw" className="object-cover opacity-40" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(5,9,20,.94)_0%,rgba(5,9,20,.72)_55%,rgba(5,9,20,.5)_100%)]" />
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-60" />
        <div className="pointer-events-none absolute -left-24 bottom-20 h-80 w-80 rounded-full bg-blue-500/20 blur-[100px]" />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] p-1 ring-1 ring-white/15">
              <img src={LOGO} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Jackisa Office</span>
          </Link>
        </div>

        <div className="relative max-w-md">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-300/70">Business operations</p>
          <h2 className="mt-4 text-4xl font-semibold leading-[1.02] tracking-[-0.045em] xl:text-[3.1rem]">
            The calm way to run
            <span className="mt-1 block font-editorial italic text-white/50">the whole business.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/45">
            Finance, people, payments and compliance in one connected workspace.
          </p>
          <ul className="mt-8 space-y-3">
            {['Accounting that closes on time', 'Payroll without the spreadsheet', 'Approvals with a clear trail'].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-[13px] text-white/65">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-300"><Check className="h-3 w-3" /></span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[10px] text-white/30">
          <ShieldCheck className="h-3.5 w-3.5" />
          VAT &amp; PAYE ready · Multi-company · Role-based access
        </div>
      </aside>

      <main className="mesh-light flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#070b14] p-1">
              <img src={LOGO} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="text-[13px] font-semibold">Jackisa Office</span>
          </Link>
          <Link href="/" className="ml-auto flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8">
          <div className={wide ? 'w-full max-w-[680px]' : 'w-full max-w-[420px]'}>{children}</div>
        </div>
        <footer className="px-5 pb-5 text-center text-[10px] text-muted-foreground sm:px-8">
          By continuing you agree to our <Link href="/legal/terms" className="underline underline-offset-2 hover:text-foreground">Terms</Link> and <Link href="/legal/privacy" className="underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>.
        </footer>
      </main>
    </div>
  )
}
