import type { Invitation, InvitationStatus, InvitationType, Profile } from "~/types";

export type { Invitation, InvitationStatus, InvitationType, Profile };

export interface InvitationWithProfiles extends Invitation {
  sender: Profile | null;
  receiver: Profile | null;
}
