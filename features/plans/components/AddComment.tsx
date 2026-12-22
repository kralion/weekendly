import { useState } from "react";
import { useSession } from "@better-auth-ui/react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Text } from "~/components/ui/text";
import { Textarea } from "~/components/ui/textarea";
import { client } from "~/lib/neon";
import { useCreateComment } from "../api/queries";

export function AddComment({
  planId,
  open,
  onOpenChange,
}: {
  planId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [comment, setComment] = useState("");
  const { data: session } = useSession(client.auth);
  const createComment = useCreateComment(planId);

  const handleSubmit = () => {
    const userId = session?.user?.id;
    if (!comment.trim() || !userId) return;
    createComment.mutate(
      { userId, message: comment.trim() },
      {
        onSuccess: () => {
          setComment("");
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Añadir comentario</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Escribe tu comentario aquí..."
            rows={4}
          />
          <div className="flex justify-end">
            <Button
              onClick={handleSubmit}
              disabled={!comment.trim() || createComment.isPending}
            >
              {createComment.isPending ? (
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <Text>Publicar</Text>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
