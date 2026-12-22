import { createFileRoute } from "@tanstack/react-router";
import { MyProfilePage } from "@features/profiles";

export const Route = createFileRoute("/_authed/my-profile/")({
  component: MyProfilePage,
});
