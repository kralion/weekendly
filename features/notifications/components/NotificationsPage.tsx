import { useNavigate } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import { ChevronLeft } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { Text } from "~/components/ui/text";
import { client } from "~/lib/neon";
import { usePendingInvitations } from "../api/queries";
import { NotificationItem } from "./NotificationItem";

export function NotificationsPage() {
  const { data: session } = useSession(client.auth);
  const userId = session?.user?.id;
  const { data: invitations = [] } = usePendingInvitations(userId);
  const navigate = useNavigate();

  return (
    <div className="flex-1 bg-background">
      <div className="app-column app-top max-w-[42rem] md:max-w-[52rem] flex items-center gap-4 py-4">
        <Button
          variant="secondary"
          size="icon"
          className="shrink-0 rounded-full"
          onClick={() => navigate({ to: "/" })}
        >
          <ChevronLeft size={24} className="text-primary" />
        </Button>
        <Text className="min-w-0 truncate text-[length:var(--step-1)] font-semibold">
          Notificaciones
        </Text>
      </div>

      <div className="app-column max-w-[42rem] md:max-w-[52rem] py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {invitations.length > 0 ? (
          invitations.map((notification) => (
            <div key={notification.id}>
              <NotificationItem notification={notification} />
              <Separator />
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center p-8 md:p-16">
            <Text className="text-muted-foreground text-center md:text-lg">
              No tienes notificaciones nuevas
            </Text>
          </div>
        )}
      </div>
    </div>
  );
}
