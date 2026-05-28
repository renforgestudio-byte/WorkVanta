import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-brand-navy p-10 text-white lg:min-h-screen">
        <Link href="/" className="inline-flex items-center gap-2">
          <img
            src="/assets/brand/workvanta-favicon.png"
            alt="WorkVanta"
            className="h-8 w-8"
          />
          <span className="text-base font-semibold">WorkVanta</span>
        </Link>

        <div className="hidden max-w-md lg:block">
          <h2 className="text-3xl font-semibold leading-tight">
            The all-in-one command center for service businesses.
          </h2>
          <p className="mt-4 text-slate-300">
            Workspace isolation, role-based access, and every operational
            module — from CRM to creative — in one connected place.
          </p>
        </div>

        <p className="hidden text-xs text-slate-400 lg:block">
          © {new Date().getFullYear()} WorkVanta
        </p>
      </div>
      <div className="flex items-center justify-center bg-brand-background p-6 lg:p-10">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
