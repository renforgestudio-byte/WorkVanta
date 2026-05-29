import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties", searchParams);
}
