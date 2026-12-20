import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "./public";
import type { PublicBusiness } from "@/lib/types";

export const PUBLIC_BUSINESS_TAG = "public-business";

// Read the public business profile from the database.
async function fetchPublicBusiness(slug: string): Promise<PublicBusiness | null> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("get_public_business", { p_slug: slug });
    if (error || !data) return null;
    const business = data as PublicBusiness;
    if (!business || !business.name) return null;
    return business;
  } catch {
    return null;
  }
}

// Keep the profile for 60 seconds. Customers can open the same booking page
// many times without a new database call each time.
const cachedPublicBusiness = unstable_cache(
  fetchPublicBusiness,
  ["public-business"],
  { revalidate: 60, tags: [PUBLIC_BUSINESS_TAG] },
);

// One call per request, so metadata and the page share the same result.
export const getPublicBusiness = cache((slug: string) => cachedPublicBusiness(slug));
