import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PlatformBanner } from "@/components/cms/platform-banner";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-brand-ink">
      <a href="#marketing-main" className="skip-link">
        Skip to content
      </a>
      <PlatformBanner visitorAudience="anonymous" />
      <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.04)] backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          >
            <Image
              src="/assets/brand/workvanta-logo.png"
              alt="WorkVanta"
              width={150}
              height={32}
              className="h-7 w-auto"
            />
          </Link>
          <nav
            className="hidden items-center gap-1 text-sm font-medium text-slate-600 md:flex"
            aria-label="Marketing navigation"
          >
            {[
              { href: "/features", label: "Features" },
              { href: "/solutions", label: "Solutions" },
              { href: "/pricing", label: "Pricing" },
              { href: "/security", label: "Security" },
              { href: "/updates", label: "Updates" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg px-3 py-2 transition-colors hover:bg-slate-100 hover:text-brand-blue"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login" className="btn-ghost hidden h-9 px-3 text-sm sm:inline-flex">
              Sign in
            </Link>
            <Link href="/contact" className="btn-secondary hidden h-9 px-3 text-sm lg:inline-flex">
              Book demo
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-blue to-brand-violet px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-px hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            >
              Start free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>
      <main id="marketing-main" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-slate-200/80 bg-slate-950 text-white">
        <div className="container grid gap-8 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <Image
              src="/assets/brand/workvanta-logo.png"
              alt="WorkVanta"
              width={150}
              height={32}
              className="h-7 w-auto brightness-0 invert"
            />
            <p className="max-w-xs text-sm leading-6 text-slate-300">
              The operating system for service businesses that need CRM,
              projects, SOPs, billing, and brand work in one place.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan" />
              Role-aware, RLS-backed workspaces
            </div>
          </div>
          <div>
            <div className="mb-3 text-sm font-semibold text-white">
              Product
            </div>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/features">Features</Link>
              </li>
              <li>
                <Link href="/pricing">Pricing</Link>
              </li>
              <li>
                <Link href="/solutions">Solutions</Link>
              </li>
              <li>
                <Link href="/updates">Updates</Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="mb-3 text-sm font-semibold text-white">
              Company
            </div>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/about">About</Link>
              </li>
              <li>
                <Link href="/blog">Blog</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="mb-3 text-sm font-semibold text-white">
              Legal
            </div>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/terms">Terms</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy</Link>
              </li>
              <li>
                <Link href="/security">Security</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} WorkVanta. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
