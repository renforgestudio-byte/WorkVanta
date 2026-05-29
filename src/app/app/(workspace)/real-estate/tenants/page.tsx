import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateTenantsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/tenants", searchParams);
}
