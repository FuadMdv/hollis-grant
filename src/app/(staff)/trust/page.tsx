import type { Metadata } from "next";
import { TrustDesk } from "@/components/trust/TrustDesk";
import { trust } from "@/server";
import { currentPerson } from "@/server/session";
import "./trust.css";

export const metadata: Metadata = { title: "Client money" };

export default async function TrustPage() {
  return <TrustDesk view={await trust.view(await currentPerson())} />;
}
