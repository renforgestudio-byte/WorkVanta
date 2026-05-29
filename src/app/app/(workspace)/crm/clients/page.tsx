import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmClientsAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/clients", searchParams);
}
