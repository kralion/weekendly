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
      className="shrink-0 rounded-full"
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
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background">
      <div className="app-column app-top max-w-[41rem] md:max-w-[48rem] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 pt-4">
          <div className="min-w-0">
            <Text className="block truncate text-[length:var(--step-2)] font-bold">
              ¡Hola! {user?.name?.split(" ")[0]} 👋
            </Text>
            <Text className="block text-base text-muted-foreground">
              Descubre planes increíbles
            </Text>
          </div>
          <div className="flex shrink-0 items-center gap-1 md:hidden">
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
          <div className="mb-2">
            <Text className="mb-3 block text-muted-foreground">Categorías</Text>
            <div className="flex gap-2 overflow-x-auto pb-2">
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

      <div className="app-column max-w-[41rem] md:max-w-[48rem] flex flex-col gap-4 pt-4 pb-8">
        {plans.length > 0 ? (
          plans.map((plan) => <PlanCard key={plan.id} plan={plan} />)
        ) : (
          <div className="mt-16 flex flex-col items-center justify-center">
            <div className="bg-muted rounded-full p-4">
              <img
                src="https://img.icons8.com/?size=300&id=97CiUKVEgclT&format=png&color=000000"
                alt="No plans"
                className="size-24"
              />
            </div>
            <Text className="mx-auto mt-5 block max-w-[min(66%,24rem)] text-center text-muted-foreground">
              No se encontraron planes que coincidan
            </Text>
          </div>
        )}
      </div>
    </div>
  );
}
