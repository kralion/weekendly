import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useSession, useSignOut } from "@better-auth-ui/react";
import { toast } from "sonner";
import { Bell, Home, LogOut, Plus, Search, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "~/components/ui/sidebar";
import { usePendingInvitations } from "@features/notifications";
import { useProfile } from "@features/profiles";
import { client } from "~/lib/neon";

const NAV_ITEMS = [
  { to: "/", label: "Inicio", icon: Home },
  { to: "/search", label: "Buscar", icon: Search },
  { to: "/plans/create", label: "Crear plan", icon: Plus },
  { to: "/notifications", label: "Notificaciones", icon: Bell },
  { to: "/my-profile", label: "Mi perfil", icon: User },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data: session } = useSession(client.auth);
  const user = session?.user;
  const { data: profile } = useProfile(user?.id);
  const { data: invitations = [] } = usePendingInvitations(user?.id);

  const navigate = useNavigate();
  const signOut = useSignOut(client.auth, {
    onSuccess: () => {
      toast.success("Sesión cerrada");
      void navigate({ to: "/auth/$path", params: { path: "sign-in" } });
    },
    onError: (error) => toast.error(error.message || "No se pudo cerrar sesión"),
  });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span className="text-sm font-semibold group-data-[collapsible=icon]:hidden">
            Weekendly
          </span>
          <span className="hidden text-sm font-semibold group-data-[collapsible=icon]:block">
            W
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegación</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                      <Link to={item.to}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.to === "/notifications" && invitations.length > 0 && (
                      <SidebarMenuBadge>{invitations.length}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip={user?.name ?? "Usuario"}>
              <Avatar className="size-8">
                <AvatarImage src={profile?.image_url ?? user?.image ?? undefined} />
                <AvatarFallback>{(profile?.username ?? user?.name)?.[0]}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 text-left">
                <span className="truncate text-sm font-medium">
                  {user?.name ?? "Usuario"}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  @{profile?.username ?? user?.email?.split("@")[0]}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Cerrar sesión"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
            >
              <LogOut />
              <span>Cerrar sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
