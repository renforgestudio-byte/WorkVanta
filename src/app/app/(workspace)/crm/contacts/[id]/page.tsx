import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmContactDetailAlias({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: AliasSearchParams;
}) {
  const { id } = await params;
  await redirectWithSearch(`/app/contacts/${id}`, searchParams);
}
