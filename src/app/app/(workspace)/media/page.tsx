import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function MediaAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/media-library", searchParams);
}
