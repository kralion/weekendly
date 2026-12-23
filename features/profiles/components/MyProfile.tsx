import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useSession, useSignOut } from "@better-auth-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Text } from "~/components/ui/text";
import { Textarea } from "~/components/ui/textarea";
import { client } from "~/lib/neon";
import { useProfile, useUpdateProfile, useUploadProfileImage } from "../api/queries";
import { profileSchema } from "../api/schemas";

export function MyProfilePage() {
  const { data: session } = useSession(client.auth);
  const user = session?.user;
  const { data: profile } = useProfile(user?.id);
  const updateProfile = useUpdateProfile();
  const uploadImage = useUploadProfileImage();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);

  const signOut = useSignOut(client.auth, {
    onSuccess: () => {
      toast.success("Sesión cerrada");
      void navigate({ to: "/auth/$path", params: { path: "sign-in" } });
    },
    onError: (error) => toast.error(error.message || "No se pudo cerrar sesión"),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: "",
      bio: "",
      phone: "",
      residency: "",
      ig_username: "",
    },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      username: profile.username,
      bio: profile.bio ?? "",
      phone: profile.phone ?? "",
      residency: profile.residency ?? "",
      ig_username: profile.ig_username ?? "",
    });
  }, [profile?.user_id, reset]);

  const saving = updateProfile.isPending || uploadImage.isPending;

  const onSubmit = async (values: z.infer<typeof profileSchema>) => {
    if (!user?.id) return;
    try {
      let imageUrl = profile?.image_url ?? undefined;
      if (file) {
        const uploaded = await uploadImage.mutateAsync(file);
        imageUrl = uploaded.url;
      }
      await updateProfile.mutateAsync({
        userId: user.id,
        patch: {
          username: values.username.trim(),
          bio: values.bio?.trim() || null,
          phone: values.phone?.trim() || null,
          residency: values.residency?.trim() || null,
          ig_username: values.ig_username?.trim() || null,
          image_url: imageUrl ?? null,
        },
      });
      setFile(null);
      toast.success("Perfil actualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al actualizar perfil");
    }
  };

  return (
    <div className="flex-1 bg-background app-column app-top max-w-[36rem] md:max-w-[44rem] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Text className="mb-4 block pt-4 text-[length:var(--step-2)] font-bold">Mi Perfil</Text>

      <div className="mb-6 flex min-w-0 items-center gap-4">
        <Avatar className="size-20 shrink-0">
          <AvatarImage src={profile?.image_url ?? user?.image ?? undefined} />
          <AvatarFallback>{(profile?.username ?? user?.name)?.[0]}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <Text className="block truncate text-[length:var(--step-1)] font-semibold">
            {user?.name ?? "Usuario"}
          </Text>
          <Text className="block truncate text-muted-foreground">
            @{profile?.username ?? user?.email?.split("@")[0]}
          </Text>
        </div>
      </div>

      <form className="flex flex-col gap-4 mb-8" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Usuario</Text>
          <Input placeholder="Usuario" {...register("username")} />
          {errors.username && (
            <Text className="text-sm text-destructive">{errors.username.message}</Text>
          )}
        </div>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Bio</Text>
          <Textarea placeholder="Cuéntanos sobre ti" rows={3} {...register("bio")} />
        </div>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Teléfono</Text>
          <Input placeholder="Teléfono" inputMode="tel" {...register("phone")} />
        </div>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Residencia</Text>
          <Input placeholder="Ciudad" {...register("residency")} />
        </div>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Instagram</Text>
          <Input placeholder="@usuario" {...register("ig_username")} />
        </div>
        <div className="space-y-1">
          <Text className="text-sm text-muted-foreground">Foto de perfil</Text>
          <Input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? "Guardando..." : "Guardar cambios"}
        </Button>
      </form>

      <div className="flex flex-col gap-2">
        <Button
          variant="outline"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}
