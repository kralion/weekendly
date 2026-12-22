import { createFileRoute } from "@tanstack/react-router";
import { CreatePlanPage } from "@features/plans";

export const Route = createFileRoute("/_authed/plans/create")({
  validateSearch: (search: Record<string, unknown>) => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  component: CreatePlanRoute,
});

function CreatePlanRoute() {
  const { id } = Route.useSearch();
  return <CreatePlanPage planId={id} />;
}
