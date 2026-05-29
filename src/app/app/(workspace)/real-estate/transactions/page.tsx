import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateTransactionsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/transactions", searchParams);
}
