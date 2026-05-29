import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function FieldServiceQuotesAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/field-service/estimates", searchParams);
}
