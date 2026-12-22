import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@features/plans";

export const Route = createFileRoute("/_authed/")({
  component: HomePage,
});
