import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function PosterGeneratorAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/creative-studio", searchParams);
}
