import type { Gender, Profile } from "~/types";

export type { Gender, Profile };

export type ProfileUpdate = Partial<
  Pick<
    Profile,
    | "username"
    | "bio"
    | "gender"
    | "phone"
    | "residency"
    | "languages"
    | "hobbies"
    | "ig_username"
    | "image_url"
  >
>;
