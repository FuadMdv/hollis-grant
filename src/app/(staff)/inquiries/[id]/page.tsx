import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InquiryDesk } from "@/components/inquiry/InquiryDesk";
import { service } from "@/server";
import { Refusal } from "@/server/refusal";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Inquiry" };

export default async function InquiryPage({ params }: PageProps<"/inquiries/[id]">) {
  const inquiry = await service.getInquiry(await currentPerson(), (await params).id).catch((error) => {
    if (error instanceof Refusal) notFound();
    throw error;
  });
  return <InquiryDesk key={inquiry.id} inquiry={inquiry} />;
}
