import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function BillingPlanAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/billing", searchParams);
}
