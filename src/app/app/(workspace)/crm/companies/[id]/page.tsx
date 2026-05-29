import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmCompanyDetailAlias({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: AliasSearchParams;
}) {
  const { id } = await params;
  await redirectWithSearch(`/app/companies/${id}`, searchParams);
}
