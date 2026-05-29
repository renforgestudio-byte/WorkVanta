import { redirectWithSearch, type AliasSearchParams } from "@/lib/route-alias";

export default async function CrmClientsHealthAlias({
  searchParams,
}: {
  searchParams: AliasSearchParams;
}) {
  await redirectWithSearch("/app/clients/health", searchParams);
}
