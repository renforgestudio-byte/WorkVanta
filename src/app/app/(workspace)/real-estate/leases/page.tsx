import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateLeasesAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/leases", searchParams);
}
