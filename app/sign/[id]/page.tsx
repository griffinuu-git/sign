import { notFound } from "next/navigation";
import { KioskFrame } from "@/components/KioskFrame";
import { getStaffById, staff } from "@/data/staff";

export const dynamicParams = false;

export function generateStaticParams() {
  return staff.map((member) => ({ id: member.id }));
}

export default async function SignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = getStaffById(id);

  if (!member) {
    notFound();
  }

  return <KioskFrame slot="sign" />;
}
