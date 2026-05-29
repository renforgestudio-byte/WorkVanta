import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "WorkVanta — Business Command Center",
    template: "%s · WorkVanta",
  },
  description:
    "WorkVanta is the all-in-one business command center for real estate, contractors, and service businesses. Unify CRM, pipeline, tasks, SOPs, and brand operations.",
  applicationName: "WorkVanta",
  authors: [{ name: "WorkVanta" }],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#06162D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla adds
          cz-shortcut-listen) mutate <body> before React hydrates. This silences
          that benign attribute mismatch without hiding real ones in children. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
