import { createFileRoute } from "@tanstack/react-router";
import { SearchPage } from "@features/plans";

export const Route = createFileRoute("/_authed/search")({
  component: SearchPage,
});
