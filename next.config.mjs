/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Allow an isolated build dir so `next build` doesn't fight a running
  // `next dev` over the shared `.next` folder. Defaults to `.next`.
  distDir: process.env.WV_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" }
    ]
  }
};

export default nextConfig;
