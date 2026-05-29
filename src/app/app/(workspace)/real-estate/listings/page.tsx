import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function ListingsPage() {
  return (
    <ModuleRouteState
      title="Listings"
      description="Listing syndication is reserved until MLS/portal provider workflows are connected."
      backHref="/app/real-estate/properties"
      backLabel="Back to properties"
    />
  );
}
