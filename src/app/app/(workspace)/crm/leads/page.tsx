import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmLeadsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/leads", searchParams);
}
