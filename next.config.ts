import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The client form of the firm's website used to stand here. Earlier links lead to the office.
  redirects: async () => [{ source: "/intake", destination: "/", permanent: false }],
  // Several projects sit side by side; without this Next guesses the wrong root folder.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
