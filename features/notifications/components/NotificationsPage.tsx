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
    <div className="min-h-screen bg-background pt-12">
      <div className="px-6 py-4 flex items-center md:mx-auto md:w-1/2">
        <Button
          variant="secondary"
          size="icon"
          className="rounded-full"
          onClick={() => navigate({ to: "/" })}
        >
          <ChevronLeft size={24} className="text-primary" />
        </Button>
        <Text className="text-xl font-semibold ml-4 md:text-2xl">Notificaciones</Text>
      </div>

      <div className="px-8 py-4 md:mx-auto md:w-1/2">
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
