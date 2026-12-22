import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@features/profiles";

export const Route = createFileRoute("/_authed/plans/profile/$id")({
  component: ProfileRoute,
});

function ProfileRoute() {
  const { id } = Route.useParams();
  return <ProfilePage userId={id} />;
}
