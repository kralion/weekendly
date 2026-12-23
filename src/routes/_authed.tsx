import { useEffect, useRef } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import { useEnsureProfile } from "@features/profiles";
import { AppSidebar } from "~/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "~/components/ui/sidebar";
import { client } from "~/lib/neon";

function AuthedLayout() {
  const { data: session, isFetching } = useSession(client.auth);
  const navigate = useNavigate();
  const ensureProfile = useEnsureProfile();
  const ensuredFor = useRef<string | null>(null);

  const signedOut = !session && !isFetching;

  useEffect(() => {
    if (signedOut) {
      void navigate({ to: "/auth/$path", params: { path: "sign-in" } });
    }
  }, [signedOut, navigate]);

  const user = session?.user;
  useEffect(() => {
    if (!user?.id || ensuredFor.current === user.id) return;
    ensuredFor.current = user.id;
    ensureProfile.mutate({
      userId: user.id,
      username: user.name || user.email.split("@")[0],
    });
  }, [user?.id, user?.name, user?.email]);

  if (!session) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-dvh">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <div className="hidden md:block">
          <SidebarTrigger className="m-2" />
        </div>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}

export const Route = createFileRoute("/_authed")({
  component: AuthedLayout,
});
