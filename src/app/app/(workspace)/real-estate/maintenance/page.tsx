import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function RealEstateMaintenanceAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/properties/maintenance", searchParams);
}
