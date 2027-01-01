import { Scale } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/sign-in/SignInForm";
import { isDemo } from "@/server/session";
import "../(staff)/staff.css";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

/** Only a firm with its own tables has accounts. The demo opens without them. */
export default function SignInPage() {
  if (isDemo()) redirect("/");
  return <SignInForm company="Hollis & Grant" mark={<Scale />} home="/" />;
}
