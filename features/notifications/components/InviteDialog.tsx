import { useState } from "react";
import { useSession } from "@better-auth-ui/react";
import { buttonVariants } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Textarea } from "~/components/ui/textarea";
import { Text } from "~/components/ui/text";
import { client } from "~/lib/neon";
import { useCreateInvitation } from "../api/queries";

export function InviteDialog({
  open,
  onOpenChange,
  planId,
  receiverId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planId: string;
  receiverId: string;
}) {
  const [message, setMessage] = useState("");
  const { data: session } = useSession(client.auth);
  const createInvitation = useCreateInvitation(session?.user?.id);

  const handleInvite = () => {
    createInvitation.mutate(
      { planId, receiverId, message },
      {
        onSuccess: () => {
          setMessage("");
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Solicitud</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Textarea
            placeholder="Mensaje de solicitud ..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
          />
        </div>
        <button
          type="button"
          disabled={createInvitation.isPending}
          className={buttonVariants({ size: "lg", className: "rounded-full mt-4" })}
          onClick={handleInvite}
        >
          {createInvitation.isPending ? (
            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
          ) : (
            <Text>Enviar</Text>
          )}
        </button>
      </DialogContent>
    </Dialog>
  );
}
