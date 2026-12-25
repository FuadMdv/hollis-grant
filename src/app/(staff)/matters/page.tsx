import type { Metadata } from "next";
import { MattersDesk } from "@/components/matters/MattersDesk";
import { service } from "@/server";

export const metadata: Metadata = { title: "Matters" };

export default async function MattersPage() {
  return <MattersDesk matters={await service.listMatters()} />;
}
