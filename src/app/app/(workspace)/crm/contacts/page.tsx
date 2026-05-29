import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmContactsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/contacts", searchParams);
}
