import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function BillingUsageAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/settings/ai/usage", searchParams);
}
