import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Photos come straight from Unsplash in the size the page asks for, so nothing is copied to our server.
  images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  // Several projects sit side by side; without this Next guesses the wrong root folder.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
