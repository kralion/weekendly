import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { Text } from "~/components/ui/text";
import type { PlanView } from "../api/types";

export function PlanCard({ plan }: { plan: PlanView; index?: number }) {
  return (
    <div className="animate-fade-in">
      <Link
        to="/plans/plan/$id"
        params={{ id: plan.id }}
        className="relative block aspect-[4/3] max-h-[500px] w-full overflow-hidden rounded-3xl bg-white"
      >
        <img
          src={plan.image_url ?? undefined}
          alt={plan.title}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(transparent, rgba(0,0,0,0.8))" }}
        />
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
          <Text className="mb-2 block text-[length:var(--step-2)] font-bold text-white">
            {plan.title}
          </Text>

          <div className="mb-2 flex min-w-0 items-center gap-1">
            <MapPin size={16} color="white" className="mr-1 shrink-0" />
            <Text className="min-w-0 truncate text-sm text-white sm:text-base">
              {plan.location}
            </Text>
          </div>

          <div className="mb-3 flex flex-wrap gap-2">
            {plan.categories.map((category, i) => (
              <div key={i} className="rounded-full bg-white/20 px-3 py-1">
                <Text className="text-sm text-white">{category}</Text>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Text className="min-w-0 truncate text-sm text-white sm:text-base">
              {plan.participants.length}/{plan.max_participants} participantes
            </Text>
            <Text className="shrink-0 text-sm text-white sm:text-base">
              {plan.date
                ? new Date(plan.date).toLocaleDateString("es", {
                    weekday: "long",
                    day: "numeric",
                  })
                : ""}
            </Text>
          </div>
        </div>
      </Link>
    </div>
  );
}
