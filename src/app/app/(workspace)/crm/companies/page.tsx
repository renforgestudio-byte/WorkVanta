import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmCompaniesAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/companies", searchParams);
}
