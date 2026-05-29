import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmClientsAllAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/clients/all", searchParams);
}
