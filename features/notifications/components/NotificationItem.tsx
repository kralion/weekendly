import { Link } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { client } from "~/lib/neon";
import { useAcceptInvitation, useRejectInvitation } from "../api/queries";
import type { InvitationWithProfiles } from "../api/types";

export function NotificationItem({ notification }: { notification: InvitationWithProfiles }) {
  const { data: session } = useSession(client.auth);
  const userId = session?.user?.id;
  const accept = useAcceptInvitation(userId);
  const reject = useRejectInvitation(userId);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="flex min-w-0 flex-[1_1_14rem] items-center gap-3">
        <Link to="/plans/profile/$id" params={{ id: notification.sender_id }}>
          <img
            src={notification.sender?.image_url ?? undefined}
            alt=""
            className="size-12 shrink-0 rounded-full object-cover"
          />
        </Link>
        <div className="min-w-0">
          <Text className="font-medium [overflow-wrap:anywhere]">
            {notification.sender?.username} te invitó a un plan
          </Text>
          <Text className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
            {notification.message}
          </Text>
        </div>
      </div>
      <div className="ml-auto flex shrink-0 gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={reject.isPending}
          onClick={() => reject.mutate(notification.id)}
        >
          Rechazar
        </Button>
        <Button
          size="sm"
          disabled={accept.isPending}
          onClick={() => accept.mutate(notification.id)}
        >
          Aceptar
        </Button>
      </div>
    </div>
  );
}
