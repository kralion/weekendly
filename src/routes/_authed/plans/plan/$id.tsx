import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "@features/plans";

export const Route = createFileRoute("/_authed/plans/plan/$id")({
  component: PlanDetailRoute,
});

function PlanDetailRoute() {
  const { id } = Route.useParams();
  return <PlanDetailPage planId={id} />;
}
