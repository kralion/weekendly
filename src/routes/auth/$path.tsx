import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "~/components/auth/auth-page";

export const Route = createFileRoute("/auth/$path")({
  validateSearch: (search: Record<string, unknown>) => {
    const redirectTo =
      typeof search.redirectTo === "string" &&
      search.redirectTo.startsWith("/") &&
      !search.redirectTo.startsWith("//")
        ? search.redirectTo
        : undefined;
    return { redirectTo };
  },
  component: AuthRoute,
});

function AuthRoute() {
  const { path } = Route.useParams();
  const { redirectTo } = Route.useSearch();
  return <AuthPage path={path} redirectTo={redirectTo} />;
}
