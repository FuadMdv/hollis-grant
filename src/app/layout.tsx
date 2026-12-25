import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Hollis & Grant", template: "%s, Hollis & Grant" },
  description: "Client intake and conflict checks for a twelve-lawyer firm",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
