import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function BrandIntelligenceAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/brand-studio", searchParams);
}
