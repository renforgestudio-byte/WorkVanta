import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmClientsActiveAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/clients/active", searchParams);
}
