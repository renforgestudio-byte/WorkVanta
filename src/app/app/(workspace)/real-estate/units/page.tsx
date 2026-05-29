import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateUnitsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/units", searchParams);
}
