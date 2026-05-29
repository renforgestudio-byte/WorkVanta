import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function LocalBusinessFormsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/forms", searchParams);
}
