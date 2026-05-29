import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateShowingsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/showings", searchParams);
}
