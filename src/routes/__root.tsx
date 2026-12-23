import { Outlet, createRootRoute, useRouter } from "@tanstack/react-router";
import { AuthProvider } from "@better-auth-ui/react";
import { Toaster } from "sonner";
import { TooltipProvider } from "~/components/ui/tooltip";
import { client } from "~/lib/neon";
import { queryClient } from "~/lib/query-client";
import "~/styles/global.css";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  const router = useRouter();

  return (
    <AuthProvider
      authClient={client.auth}
      queryClient={queryClient}
      redirectTo="/"
      socialProviders={[]}
      emailAndPassword={{ requireEmailVerification: false }}
      navigate={({ to, replace }) => {
        const safe = to.startsWith("//") ? "/" : to;
        void router.navigate({ href: safe, replace });
      }}
    >
      <TooltipProvider>
        <Outlet />
      </TooltipProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          classNames: {
            toast: "w-full max-w-md",
          },
        }}
      />
    </AuthProvider>
  );
}
