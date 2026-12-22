import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "~/lib/neon";
import { toInvitation, toInvitations } from "./services";

type RpcResult = { data: unknown; error: unknown };

const rpc = (fn: string, args?: Record<string, unknown>) =>
  (client.rpc as unknown as (name: string, params?: Record<string, unknown>) => Promise<RpcResult>)(
    fn,
    args
  );

export const invitationKeys = {
  all: ["invitations"] as const,
  pending: (userId: string) => [...invitationKeys.all, "pending", userId] as const,
};

export const pendingInvitationsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: invitationKeys.pending(userId),
    queryFn: async () => {
      const { data, error } = await client
        .from("invitations")
        .select(
          "*, sender:profiles!invitations_sender_id_fkey(*), receiver:profiles!invitations_receiver_id_fkey(*)"
        )
        .eq("receiver_id", userId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return toInvitations(data);
    },
  });

export function usePendingInvitations(userId: string | undefined) {
  return useQuery({
    ...pendingInvitationsQueryOptions(userId ?? ""),
    enabled: !!userId,
  });
}

export function useAcceptInvitation(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (invitationId: number) => {
      const { data, error } = await rpc("accept_invitation", { p_invitation_id: invitationId });
      if (error) throw error;
      return toInvitation(data);
    },
    onSuccess: () => {
      toast.success("Invitación aceptada");
      if (userId) void qc.invalidateQueries({ queryKey: invitationKeys.pending(userId) });
      void qc.invalidateQueries({ queryKey: ["plans"] });
    },
    onError: () => toast.error("Error al aceptar la invitación"),
  });
}

export function useRejectInvitation(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (invitationId: number) => {
      const { error } = await client
        .from("invitations")
        .update({ status: "rejected" })
        .eq("id", invitationId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Invitación rechazada");
      if (userId) void qc.invalidateQueries({ queryKey: invitationKeys.pending(userId) });
    },
    onError: () => toast.error("Error al rechazar la invitación"),
  });
}

export function useCreateInvitation(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      planId,
      receiverId,
      message,
    }: {
      planId: string;
      receiverId: string;
      message: string;
    }) => {
      if (!userId) throw new Error("not signed in");
      const { error } = await client.from("invitations").insert({
        plan_id: planId,
        sender_id: userId,
        receiver_id: receiverId,
        message,
        status: "pending",
        type: "request",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Invitación enviada");
      void qc.invalidateQueries({ queryKey: invitationKeys.all });
    },
    onError: () => toast.error("Error al enviar la invitación"),
  });
}
