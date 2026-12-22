import { useNavigate } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import { Bell, BellDot, Plus, Search } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { usePendingInvitations } from "@features/notifications";
import { useProfile } from "@features/profiles";
import { client } from "~/lib/neon";
import { usePlanList } from "../api/queries";
import { CATEGORIES } from "../api/types";
import type { PlanFilters } from "../api/types";
import { usePlansUi } from "../stores/plans-ui";
import { PlanCard } from "./PlanCard";

function CategoryButton({
  category,
  isSelected,
  onClick,
}: {
  category: { id: string; name: string };
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant={isSelected ? "default" : "secondary"}
      className="mr-2 rounded-full"
      onClick={onClick}
    >
      <Text className={isSelected ? "text-primary-foreground" : "text-foreground"}>
        {category.name}
      </Text>
    </Button>
  );
}

export function HomePage() {
  const { data: session } = useSession(client.auth);
  const user = session?.user;
  const { data: profile } = useProfile(user?.id);
  const { data: invitations = [] } = usePendingInvitations(user?.id);
  const navigate = useNavigate();
  const { selectedCategory, filters, setSelectedCategory, resetFilters } = usePlansUi();

  const categoryName = CATEGORIES.find((cat) => cat.id === selectedCategory)?.name;
  const effectiveFilters: PlanFilters =
    filters ?? (categoryName ? { categories: [categoryName] } : {});

  const { data: plans = [], isLoading } = usePlanList(effectiveFilters);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="overflow-y-auto">
        <div className="flex flex-col gap-4 md:w-[650px] md:mx-auto md:px-4">
          <div className="flex-row items-center justify-between p-4 md:w-[650px]">
            <div>
              <Text className="text-2xl font-bold">
                ¡Hola! {user?.name?.split(" ")[0]} 👋
              </Text>
              <Text className="text-base text-muted-foreground">
                Descubre planes increíbles
              </Text>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                className="rounded-full"
                size="icon"
                onClick={() => {
                  if (filters) resetFilters();
                  else navigate({ to: "/search" });
                }}
              >
                <Search className="text-primary" size={24} />
              </Button>
              <Button
                variant="ghost"
                className="rounded-full"
                size="icon"
                onClick={() => navigate({ to: "/notifications" })}
              >
                {invitations.length > 0 ? (
                  <BellDot className="text-primary" size={24} />
                ) : (
                  <Bell className="text-primary" size={24} />
                )}
              </Button>
              <Button
                variant="ghost"
                className="rounded-full"
                size="icon"
                onClick={() => navigate({ to: "/plans/create", search: { id: undefined } })}
              >
                <Plus className="text-primary" size={24} />
              </Button>
              <Button
                variant="ghost"
                className="rounded-full"
                size="icon"
                onClick={() => navigate({ to: "/my-profile" })}
              >
                <Avatar>
                  <AvatarImage src={profile?.image_url ?? user?.image ?? undefined} />
                  <AvatarFallback>
                    <Text>{user?.name?.[0]}</Text>
                  </AvatarFallback>
                </Avatar>
              </Button>
            </div>
          </div>

          {!filters && (
            <div className="md:px-4 mb-8">
              <Text className="text-muted-foreground px-4 mb-4">Categorías</Text>
              <div className="overflow-x-auto pl-4 md:pl-4 flex gap-2 pb-2">
                {CATEGORIES.map((category) => (
                  <CategoryButton
                    key={category.id}
                    category={category}
                    isSelected={selectedCategory === category.id}
                    onClick={() => setSelectedCategory(category.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          {plans.length > 0 ? (
            plans.map((plan, index) => <PlanCard key={plan.id} plan={plan} index={index} />)
          ) : (
            <div className="flex-1 mt-16 flex flex-col items-center justify-center md:max-w-4xl md:mx-auto">
              <div className="bg-muted rounded-full p-4">
                <img
                  src="https://img.icons8.com/?size=300&id=97CiUKVEgclT&format=png&color=000000"
                  alt="No plans"
                  className="w-[100px] h-[100px]"
                />
              </div>
              <Text className="text-center mt-5 text-muted-foreground mx-auto max-w-[66%]">
                No se encontraron planes que coincidan
              </Text>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
