import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function BillingInvoicesAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/finance/invoices", searchParams);
}
