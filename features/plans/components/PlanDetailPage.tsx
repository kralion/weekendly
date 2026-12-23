import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSession } from "@better-auth-ui/react";
import {
  Calendar,
  ChevronLeft,
  Flag,
  MapPin,
  Pen,
  Share2,
  TriangleAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { InviteDialog } from "@features/notifications";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { client } from "~/lib/neon";
import { capitalize } from "~/lib/utils";
import { useComments, useJoinPlan, useLeavePlan, usePlan } from "../api/queries";
import { AddComment } from "./AddComment";
import { Confirmed } from "./Confirmed";
import { PeopleJoinedDialog } from "./PeopleJoinedDialog";
import { ReportPlan } from "./ReportPlan";

export function PlanDetailPage({ planId }: { planId: string }) {
  const { data: session } = useSession(client.auth);
  const user = session?.user;
  const { data: plan, isLoading } = usePlan(planId);
  const { data: comments = [] } = useComments(planId);
  const joinPlan = useJoinPlan();
  const leavePlan = useLeavePlan();
  const navigate = useNavigate();

  const [showConfirmed, setShowConfirmed] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Text className="text-muted-foreground">Plan no encontrado</Text>
      </div>
    );
  }

  const handleJoinPlan = () => {
    joinPlan.mutate(plan.id, {
      onSuccess: () => setShowConfirmed(true),
    });
  };

  const handleLeavePlan = () => {
    leavePlan.mutate(plan.id, {
      onSuccess: () => navigate({ to: "/" }),
    });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/plans/plan/${plan.id}`;
    await navigator.clipboard.writeText(url);
    toast.success("Enlace copiado al portapapeles");
  };

  const isCreator = user?.id === plan.creator_id;
  const isParticipant = !!user?.id && plan.participants.includes(user.id);

  return (
    <div className="flex-1 bg-background">
      <div className="app-column app-top max-w-[42rem] md:max-w-[52rem] pb-10">
        <div className="relative aspect-[4/3] max-h-[400px] w-full overflow-hidden sm:rounded-xl">
          <img
            src={plan.image_url ?? undefined}
            alt={plan.title}
            className="absolute inset-0 w-full h-full object-cover md:rounded-xl"
          />
          <div
            className="absolute inset-0 md:rounded-xl"
            style={{
              background: "linear-gradient(rgba(0,0,0,0.5), transparent, rgba(0,0,0,0.8))",
            }}
          />

          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
            <button
              onClick={() => navigate({ to: "/" })}
              className="flex size-10 items-center justify-center rounded-full bg-black/20 pointer-coarse:size-11 hover:bg-black/30"
            >
              <ChevronLeft size={24} color="white" />
            </button>
            {isCreator && (
              <button
                onClick={() =>
                  navigate({ to: "/plans/create", search: { id: plan.id } })
                }
                className="flex size-10 items-center justify-center rounded-full bg-black/20 pointer-coarse:size-11 hover:bg-black/30"
              >
                <Pen size={20} color="white" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <Text className="mb-2 block text-[length:var(--step-2)] font-bold">{plan.title}</Text>

          {plan.reports > 10 && (
            <div className="bg-destructive/10 p-4 rounded-lg mb-4 flex items-center gap-2">
              <TriangleAlert size={20} className="text-primary" />
              <Text className="text-sm text-destructive flex-1">
                Este plan ha sido reportado múltiples veces. Te recomendamos ser precavido
                antes de unirte.
              </Text>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="mb-4 flex min-w-0 items-center gap-1">
                <MapPin size={16} className="mr-1 text-primary" />
                <Text className="text-sm [overflow-wrap:anywhere]">{plan.location}</Text>
              </div>
              <div className="flex flex-wrap gap-2 mb-6">
                {plan.categories.map((interest, index) => (
                  <div key={index} className="bg-primary/10 px-3 py-1 rounded-full">
                    <Text className="text-sm text-primary">{interest}</Text>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                className="rounded-full"
                variant="ghost"
                onClick={handleShare}
              >
                <Share2 size={20} className="text-primary" />
              </Button>
              <Button
                size="icon"
                className="rounded-full"
                variant="ghost"
                onClick={() => setReportOpen(true)}
              >
                <Flag size={20} className="text-primary" />
              </Button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Calendar size={16} className="mr-2 text-primary" />
              {plan.date && (
                <Text>
                  {capitalize(new Date(plan.date).toLocaleDateString("es"))} -{" "}
                  {new Date(plan.date)
                    .toLocaleTimeString("es", {
                      hour: "numeric",
                      minute: "numeric",
                      hour12: true,
                    })
                    .toUpperCase()}
                </Text>
              )}
            </div>
            <button
              onClick={() => setPeopleOpen(true)}
              className="flex min-h-10 items-center gap-2 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
            >
              <Users size={16} className="mr-2 text-primary" />
              <Text>
                {plan.participants.length}/{plan.max_participants}
              </Text>
            </button>
          </div>

          <div className="bg-muted p-4 rounded-lg md:p-6">
            <Text className="text-muted-foreground md:text-base">{plan.description}</Text>
          </div>
        </div>

        {!isCreator && (
          <div className="flex flex-wrap items-center gap-1 py-4">
            <Text className="text-sm text-muted-foreground">Organizado por</Text>
            <Link
              to="/plans/profile/$id"
              params={{ id: plan.creator_id }}
              className="text-sm font-semibold text-primary"
            >
              @{plan.profiles?.username || "usuario"}
            </Link>
          </div>
        )}

        {isParticipant && !isCreator && (
          <Button
            size="lg"
            className="my-4 w-full rounded-full sm:w-auto"
            disabled={leavePlan.isPending}
            onClick={handleLeavePlan}
          >
            <Text className="text-white font-semibold">Salir del Plan</Text>
          </Button>
        )}

        {!isParticipant && !isCreator && (
          <Button
            size="lg"
            className="mt-4 mb-8 w-full rounded-full sm:w-auto"
            variant={plan.is_private ? "secondary" : "default"}
            disabled={joinPlan.isPending}
            onClick={plan.is_private ? () => setInviteOpen(true) : handleJoinPlan}
          >
            <Text className="font-semibold">
              {plan.is_private ? "Solicitar unirme" : "Unirme al plan"}
            </Text>
          </Button>
        )}

        <div className="mt-16">
          <div className="mb-4 flex items-center justify-between gap-2">
            <Text className="text-[length:var(--step-1)] font-semibold">Comentarios</Text>
            <button
              onClick={() => setCommentOpen(true)}
              className="min-h-10 text-primary pointer-coarse:min-h-11"
            >
              Comentar
            </button>
          </div>

          {comments.length > 0 ? (
            <div className="flex flex-col gap-4">
              {comments.map((comment) => (
                <div className="flex items-start gap-2" key={comment.id}>
                  <Link to="/plans/profile/$id" params={{ id: comment.user_id }}>
                    <img
                      src={comment.profiles?.image_url ?? undefined}
                      alt=""
                      className="size-10 shrink-0 rounded-full object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <Text className="font-medium text-muted-foreground">
                        {comment.profiles?.username}
                      </Text>
                      <Text className="text-sm">
                        {comment.created_at
                          ? new Date(comment.created_at).toLocaleDateString()
                          : ""}
                      </Text>
                    </div>
                    <Text className="font-medium [overflow-wrap:anywhere]">{comment.message}</Text>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-muted p-4 rounded-lg">
              <Text className="text-center text-muted-foreground">No hay comentarios aún</Text>
            </div>
          )}
        </div>

        {showConfirmed && (
          <Confirmed
            planTitle={plan.title}
            planImage={plan.image_url ?? ""}
            userImage={user?.image ?? ""}
            onClose={() => setShowConfirmed(false)}
            creatorPhone={plan.profiles?.phone}
          />
        )}
        <InviteDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          planId={planId}
          receiverId={plan.creator_id}
        />
        <PeopleJoinedDialog open={peopleOpen} onOpenChange={setPeopleOpen} planId={planId} />
        <AddComment planId={planId} open={commentOpen} onOpenChange={setCommentOpen} />
        <ReportPlan planId={planId} open={reportOpen} onOpenChange={setReportOpen} />
      </div>
    </div>
  );
}
