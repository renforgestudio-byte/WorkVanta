import "server-only";
import { redirect } from "next/navigation";

export type AliasSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export async function redirectWithSearch(
  target: string,
  searchParams?: AliasSearchParams
): Promise<never> {
  const params = searchParams ? await searchParams : {};
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      value.forEach((entry) => query.append(key, entry));
    } else if (typeof value === "string") {
      query.set(key, value);
    }
  }

  const qs = query.toString();
  redirect(qs ? `${target}?${qs}` : target);
}
