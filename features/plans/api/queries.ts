import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadImage } from "~/lib/api";
import { client } from "~/lib/neon";
import { toComment, toComments, toPlan, toPlans } from "./services";
import type { NewPlan, PlanFilters, PlanUpdate, Profile } from "./types";

type RpcResult = { data: unknown; error: unknown };

const rpc = (fn: string, args?: Record<string, unknown>) =>
  (client.rpc as unknown as (name: string, params?: Record<string, unknown>) => Promise<RpcResult>)(
    fn,
    args
  );

export const planKeys = {
  all: ["plans"] as const,
  list: (f?: PlanFilters) => [...planKeys.all, "list", f ?? {}] as const,
  detail: (id: string) => [...planKeys.all, "detail", id] as const,
  participants: (id: string) => [...planKeys.all, "participants", id] as const,
  comments: (id: string) => [...planKeys.all, "comments", id] as const,
};

export const plansQueryOptions = (f: PlanFilters = {}) =>
  queryOptions({
    queryKey: planKeys.list(f),
    queryFn: async () => {
      let query = client
        .from("plans")
        .select("*, profiles:creator_id(*)")
        .eq("status", "activo");
      if (f.categories?.length) query = query.overlaps("categories", f.categories);
      if (f.from) query = query.gte("date", f.from);
      if (f.to) query = query.lte("date", f.to);
      if (f.location) query = query.ilike("location", `%${f.location.trim()}%`);
      const { data, error } = await query.order("date", { ascending: true });
      if (error) throw error;
      return toPlans(data);
    },
  });

export function usePlanList(filters: PlanFilters = {}) {
  return useQuery(plansQueryOptions(filters));
}

export const planQueryOptions = (id: string) =>
  queryOptions({
    queryKey: planKeys.detail(id),
    queryFn: async () => {
      const { data, error } = await client
        .from("plans")
        .select("*, profiles:creator_id(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return toPlan(data);
    },
  });

export function usePlan(id: string | undefined) {
  return useQuery({ ...planQueryOptions(id ?? ""), enabled: !!id });
}

export const participantsQueryOptions = (id: string) =>
  queryOptions({
    queryKey: planKeys.participants(id),
    queryFn: async () => {
      const { data: planRow, error: planError } = await client
        .from("plans")
        .select("participants")
        .eq("id", id)
        .maybeSingle();
      if (planError) throw planError;
      const ids = (planRow?.participants as string[] | null) ?? [];
      if (ids.length === 0) return [] as Profile[];
      const { data, error } = await client.from("profiles").select("*").in("user_id", ids);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

export function useParticipants(id: string, enabled = true) {
  return useQuery({ ...participantsQueryOptions(id), enabled: enabled && !!id });
}

export const commentsQueryOptions = (planId: string) =>
  queryOptions({
    queryKey: planKeys.comments(planId),
    queryFn: async () => {
      const { data, error } = await client
        .from("comments")
        .select("*, profiles:user_id(*)")
        .eq("plan_id", planId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return toComments(data);
    },
  });

export function useComments(planId: string | undefined) {
  return useQuery({ ...commentsQueryOptions(planId ?? ""), enabled: !!planId });
}

function joinErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("plan_full")) return "El plan está copado";
  if (message.includes("plan_not_active")) return "El plan no está activo";
  if (message.includes("plan_not_found")) return "Plan no encontrado";
  return "Error al unirse al plan";
}

export function useJoinPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (planId: string) => {
      const { data, error } = await rpc("join_plan", { p_plan_id: planId });
      if (error) throw error;
      return toPlan(data);
    },
    onSuccess: (plan) => {
      if (plan) qc.setQueryData(planKeys.detail(plan.id), plan);
      void qc.invalidateQueries({ queryKey: planKeys.all });
    },
    onError: (error) => toast.error(joinErrorMessage(error)),
  });
}

export function useLeavePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (planId: string) => {
      const { data, error } = await rpc("leave_plan", { p_plan_id: planId });
      if (error) throw error;
      return toPlan(data);
    },
    onSuccess: () => {
      toast.success("Saliste del plan");
      void qc.invalidateQueries({ queryKey: planKeys.all });
    },
    onError: () => toast.error("Error al abandonar el plan"),
  });
}

export function useReportPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (planId: string) => {
      const { data, error } = await rpc("report_plan", { p_plan_id: planId });
      if (error) throw error;
      return toPlan(data);
    },
    onSuccess: (plan) => {
      if (plan) qc.setQueryData(planKeys.detail(plan.id), plan);
      void qc.invalidateQueries({ queryKey: planKeys.all });
      toast.success("Plan reportado con éxito");
    },
    onError: () => toast.error("No se pudo reportar el plan"),
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewPlan) => {
      const { data, error } = await client.from("plans").insert(input).select("*").single();
      if (error) throw error;
      return toPlan(data);
    },
    onSuccess: () => {
      toast.success("Plan creado exitosamente");
      void qc.invalidateQueries({ queryKey: planKeys.all });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Error al crear plan"),
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: PlanUpdate }) => {
      const { data, error } = await client
        .from("plans")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return toPlan(data);
    },
    onSuccess: (plan) => {
      if (plan) qc.setQueryData(planKeys.detail(plan.id), plan);
      void qc.invalidateQueries({ queryKey: planKeys.all });
      toast.success("Plan actualizado exitosamente");
    },
    onError: () => toast.error("Error al actualizar plan"),
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await client.from("plans").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Plan eliminado exitosamente");
      void qc.invalidateQueries({ queryKey: planKeys.all });
    },
    onError: () => toast.error("Error al eliminar plan"),
  });
}

export function useUploadPlanImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      if (file.size > 8 * 1024 * 1024) throw new Error("La imagen no puede superar 8 MB");
      return uploadImage(file, "plans");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "No se pudo subir la imagen"),
  });
}

export function useCreateComment(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      message,
    }: {
      userId: string;
      message: string;
    }) => {
      const { data, error } = await client
        .from("comments")
        .insert({ plan_id: planId, user_id: userId, message })
        .select("*, profiles:user_id(*)")
        .single();
      if (error) throw error;
      return toComment(data);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: planKeys.comments(planId) });
      toast.success("¡Comentario añadido con éxito!");
    },
    onError: () => toast.error("No se pudo añadir el comentario"),
  });
}
