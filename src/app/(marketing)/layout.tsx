import Link from "next/link";
import type { ReactNode } from "react";
import { PlatformBanner } from "@/components/cms/platform-banner";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PlatformBanner visitorAudience="anonymous" />
      <header className="sticky top-0 z-30 border-b border-brand-border bg-white/90 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img
              src="/assets/brand/workvanta-logo.png"
              alt="WorkVanta"
              className="h-7 w-auto"
            />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-brand-ink md:flex">
            <Link href="/features" className="hover:text-brand-blue">
              Features
            </Link>
            <Link href="/solutions" className="hover:text-brand-blue">
              Solutions
            </Link>
            <Link href="/pricing" className="hover:text-brand-blue">
              Pricing
            </Link>
            <Link href="/blog" className="hover:text-brand-blue">
              Blog
            </Link>
            <Link href="/updates" className="hover:text-brand-blue">
              Updates
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost h-9 px-3 text-sm">
              Sign in
            </Link>
            <Link href="/signup" className="btn-primary h-9 px-3 text-sm">
              Get started
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-brand-border bg-slate-50">
        <div className="container grid gap-8 py-12 md:grid-cols-4">
          <div className="space-y-3">
            <img
              src="/assets/brand/workvanta-logo.png"
              alt="WorkVanta"
              className="h-7 w-auto"
            />
            <p className="text-sm text-brand-muted">
              The all-in-one command center for service businesses.
            </p>
          </div>
          <div>
            <div className="mb-3 text-sm font-semibold text-brand-deep">
              Product
            </div>
            <ul className="space-y-2 text-sm text-brand-muted">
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
            <div className="mb-3 text-sm font-semibold text-brand-deep">
              Company
            </div>
            <ul className="space-y-2 text-sm text-brand-muted">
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
            <div className="mb-3 text-sm font-semibold text-brand-deep">
              Legal
            </div>
            <ul className="space-y-2 text-sm text-brand-muted">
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
        <div className="border-t border-brand-border py-5 text-center text-xs text-brand-muted">
          © {new Date().getFullYear()} WorkVanta. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
