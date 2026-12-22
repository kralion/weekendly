import { useEffect, useRef } from "react";
import { Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import { useEnsureProfile } from "@features/profiles";
import { client } from "~/lib/neon";

function AuthedLayout() {
  const { data: session, isFetching } = useSession(client.auth);
  const location = useLocation();
  const navigate = useNavigate();
  const ensureProfile = useEnsureProfile();
  const ensuredFor = useRef<string | null>(null);

  const signedOut = !session && !isFetching;

  useEffect(() => {
    if (signedOut) {
      void navigate({
        to: "/auth/$path",
        params: { path: "sign-in" },
        search: { redirectTo: location.href },
      });
    }
  }, [signedOut, navigate, location.href]);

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
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return <Outlet />;
}

export const Route = createFileRoute("/_authed")({
  component: AuthedLayout,
});
