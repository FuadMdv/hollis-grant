import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InquiryDesk } from "@/components/inquiry/InquiryDesk";
import { PageHead } from "@/components/ui";
import { formatMoment } from "@/lib/clock";
import { service } from "@/server";
import { Refusal } from "@/server/refusal";
import { currentPerson } from "@/server/session";

export const metadata: Metadata = { title: "Inquiry" };

const SOURCE = { website: "website form", email: "email", phone: "phone call" };

export default async function InquiryPage({ params }: PageProps<"/inquiries/[id]">) {
  const inquiry = await service.getInquiry(await currentPerson(), (await params).id).catch((error) => {
    if (error instanceof Refusal) notFound();
    throw error;
  });
  const { id, title, attorney, source, receivedAt } = inquiry;

  return (
    <>
      <PageHead title={title} note={`${id}, ${SOURCE[source]}, ${formatMoment(receivedAt)}. ${attorney ? `For ${attorney}` : "No attorney yet"}.`} />
      <InquiryDesk key={id} inquiry={inquiry} />
    </>
  );
}
