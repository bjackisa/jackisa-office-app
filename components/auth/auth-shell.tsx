import Link from 'next/link'
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react'

const LOGO = 'https://res.cloudinary.com/dsijcu1om/image/upload/v1772089694/2_en3tei.png'

export function AuthShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[hsl(222_40%_8%)] p-10 text-white lg:flex xl:p-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(217_91%_60%/0.14),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] p-1.5 ring-1 ring-white/10">
              <img src={LOGO} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Jackisa Office</span>
          </Link>
        </div>

        <div className="relative max-w-md">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-300/70">Business operations</p>
          <h2 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-[-0.035em] xl:text-[2.75rem]">
            The calm way to run the whole business.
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

      <main className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(222_40%_8%)] p-1.5">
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
          By continuing you agree to our <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">Terms</Link> and <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>.
        </footer>
      </main>
    </div>
  )
}
