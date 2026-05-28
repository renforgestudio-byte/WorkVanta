import { redirect } from "next/navigation";

// Architecture spec uses `/app/brand`. Brand Studio lives at
// `/app/brand-studio`; this route exists so the spec'd URL works.
export default function BrandRedirect() {
  redirect("/app/brand-studio");
}
