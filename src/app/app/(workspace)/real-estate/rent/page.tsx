import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateRentAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/rent-collection", searchParams);
}
