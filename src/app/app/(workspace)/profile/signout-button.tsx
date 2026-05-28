"use client";

import { LogOut } from "lucide-react";

export function SignOutButton() {
  return (
    <form method="post" action="/auth/signout">
      <button type="submit" className="btn-secondary h-9 px-3 text-sm">
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </form>
  );
}
