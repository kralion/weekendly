import { Text } from "~/components/ui/text";
import { useProfile } from "../api/queries";

export function ProfilePage({ userId }: { userId: string }) {
  const { data: profile, isLoading } = useProfile(userId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Text className="text-muted-foreground">Perfil no encontrado</Text>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="flex flex-col items-center">
        <img
          src={profile.image_url ?? undefined}
          alt=""
          className="w-24 h-24 rounded-full object-cover mb-4"
        />
        <Text className="text-2xl font-bold">@{profile.username}</Text>
        <Text className="text-muted-foreground">{profile.bio}</Text>
      </div>
    </div>
  );
}
