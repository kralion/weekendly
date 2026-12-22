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
    <div className="flex items-center justify-between py-4">
      <div className="flex items-center gap-3">
        <Link to="/plans/profile/$id" params={{ id: notification.sender_id }}>
          <img
            src={notification.sender?.image_url ?? undefined}
            alt=""
            className="w-12 h-12 rounded-full object-cover"
          />
        </Link>
        <div>
          <Text className="font-medium">
            {notification.sender?.username} te invitó a un plan
          </Text>
          <Text className="text-sm text-muted-foreground">{notification.message}</Text>
        </div>
      </div>
      <div className="flex gap-2">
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
