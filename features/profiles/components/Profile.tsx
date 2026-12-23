import { Text } from "~/components/ui/text";
import { useProfile } from "../api/queries";

export function ProfilePage({ userId }: { userId: string }) {
  const { data: profile, isLoading } = useProfile(userId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center flex-1">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center flex-1">
        <Text className="text-muted-foreground">Perfil no encontrado</Text>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background app-column app-top max-w-[36rem] md:max-w-[44rem] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center pt-4">
        <img
          src={profile.image_url ?? undefined}
          alt=""
          className="mb-4 size-24 rounded-full object-cover"
        />
        <Text className="text-[length:var(--step-2)] font-bold [overflow-wrap:anywhere]">
          @{profile.username}
        </Text>
        <Text className="text-center text-muted-foreground [overflow-wrap:anywhere]">
          {profile.bio}
        </Text>
      </div>
    </div>
  );
}
