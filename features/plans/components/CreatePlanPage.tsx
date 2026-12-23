import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Text } from "~/components/ui/text";
import { Textarea } from "~/components/ui/textarea";
import { client } from "~/lib/neon";
import { useCreatePlan, usePlan, useUpdatePlan, useUploadPlanImage } from "../api/queries";
import { planSchema } from "../api/schemas";
import { CATEGORIES } from "../api/types";

function toLocalInputValue(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const offset = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function CreatePlanPage({ planId }: { planId?: string }) {
  const editing = !!planId;
  const { data: session } = useSession(client.auth);
  const userId = session?.user?.id;
  const { data: existingPlan } = usePlan(planId);
  const createPlan = useCreatePlan();
  const updatePlan = useUpdatePlan();
  const uploadImage = useUploadPlanImage();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof planSchema>>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      title: "",
      description: "",
      location: "",
      categories: [],
      date: "",
      max_participants: 2,
      is_private: false,
    },
  });

  const categories = watch("categories");

  useEffect(() => {
    if (!existingPlan) return;
    reset({
      title: existingPlan.title,
      description: existingPlan.description ?? "",
      location: existingPlan.location ?? "",
      categories: existingPlan.categories,
      date: toLocalInputValue(existingPlan.date),
      max_participants: existingPlan.max_participants,
      is_private: existingPlan.is_private,
    });
    setImageUrl(existingPlan.image_url);
  }, [existingPlan?.id, reset]);

  const toggleCategory = (name: string) => {
    const current = categories ?? [];
    setValue(
      "categories",
      current.includes(name) ? current.filter((c) => c !== name) : [...current, name],
      { shouldValidate: true }
    );
  };

  const saving = createPlan.isPending || updatePlan.isPending || uploadImage.isPending;

  const onSubmit = async (values: z.infer<typeof planSchema>) => {
    if (!userId) return;
    try {
      let finalImageUrl = imageUrl;
      if (file) {
        const uploaded = await uploadImage.mutateAsync(file);
        finalImageUrl = uploaded.url;
      }

      const payload = {
        title: values.title.trim(),
        description: values.description?.trim() || null,
        location: values.location?.trim() || null,
        categories: values.categories,
        date: new Date(values.date).toISOString(),
        max_participants: values.max_participants,
        is_private: values.is_private,
        image_url: finalImageUrl,
      };

      if (editing && planId) {
        await updatePlan.mutateAsync({ id: planId, patch: payload });
        void navigate({ to: "/plans/plan/$id", params: { id: planId } });
      } else {
        const created = await createPlan.mutateAsync({
          ...payload,
          creator_id: userId,
          status: "activo",
        });
        if (created) void navigate({ to: "/plans/plan/$id", params: { id: created.id } });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el plan");
    }
  };

  return (
    <div className="flex-1 bg-background app-column app-top max-w-[36rem] md:max-w-[44rem] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Text className="mb-4 block pt-4 text-[length:var(--step-2)] font-bold">
        {editing ? "Editar Plan" : "Crear Plan"}
      </Text>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Título</Text>
          <Input placeholder="Título del plan" {...register("title")} />
          {errors.title && (
            <Text className="text-sm text-destructive">{errors.title.message}</Text>
          )}
        </div>

        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Descripción</Text>
          <Textarea placeholder="Describe el plan" rows={4} {...register("description")} />
        </div>

        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Ubicación</Text>
          <Input placeholder="Lugar del plan" {...register("location")} />
        </div>

        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Fecha y hora</Text>
          <Input type="datetime-local" {...register("date")} />
          {errors.date && (
            <Text className="text-sm text-destructive">{errors.date.message}</Text>
          )}
        </div>

        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Máximo de participantes</Text>
          <Input
            type="number"
            min={2}
            max={50}
            {...register("max_participants", { valueAsNumber: true })}
          />
          {errors.max_participants && (
            <Text className="text-sm text-destructive">
              {errors.max_participants.message}
            </Text>
          )}
        </div>

        <div className="space-y-2">
          <Text className="text-sm text-muted-foreground">Categorías</Text>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <Button
                key={category.id}
                type="button"
                variant={categories?.includes(category.name) ? "default" : "secondary"}
                onClick={() => toggleCategory(category.name)}
              >
                <Text
                  className={
                    categories?.includes(category.name)
                      ? "text-primary-foreground"
                      : "text-foreground"
                  }
                >
                  {category.name}
                </Text>
              </Button>
            ))}
          </div>
          {errors.categories && (
            <Text className="text-sm text-destructive">{errors.categories.message}</Text>
          )}
        </div>

        <label className="flex items-center gap-2">
          <input type="checkbox" {...register("is_private")} />
          <Text className="text-sm">Plan privado (requiere solicitud)</Text>
        </label>

        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Imagen del plan</Text>
          <Input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pb-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
            onClick={() =>
              editing && planId
                ? navigate({ to: "/plans/plan/$id", params: { id: planId } })
                : navigate({ to: "/" })
            }
          >
            Volver
          </Button>
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={saving}>
            {saving ? "Guardando..." : editing ? "Guardar cambios" : "Crear plan"}
          </Button>
        </div>
      </form>
    </div>
  );
}
