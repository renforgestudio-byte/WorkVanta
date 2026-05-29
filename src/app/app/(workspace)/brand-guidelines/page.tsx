import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function BrandGuidelinesAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/brand-studio", searchParams);
}
