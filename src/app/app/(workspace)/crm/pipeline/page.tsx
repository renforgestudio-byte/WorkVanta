import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmPipelineAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/pipeline", searchParams);
}
