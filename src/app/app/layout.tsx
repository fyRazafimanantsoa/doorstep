import { redirect } from "next/navigation";
import { getCurrentUser, getOwnerData } from "@/lib/supabase/queries";
import AppShell from "./AppShell";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { business, bookings, clients, hasOlder, setup, clientsError, error } =
    await getOwnerData(user.id);

  return (
    <AppShell
      userId={user.id}
      email={user.email ?? ""}
      initialBusiness={business}
      initialBookings={bookings}
      initialHasOlder={hasOlder}
      initialClients={clients}
      initialSetup={setup}
      initialClientsError={clientsError}
      initialBusinessError={error}
    >
      {children}
    </AppShell>
  );
}
