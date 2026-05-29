import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstatePropertiesAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties", searchParams);
}
