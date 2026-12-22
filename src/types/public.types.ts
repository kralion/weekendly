export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      comments: {
        Row: {
          created_at: string
          id: number
          message: string
          plan_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          message: string
          plan_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          message?: string
          plan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          id: number
          message: string | null
          plan_id: string
          receiver_id: string
          sender_id: string
          status: Database["public"]["Enums"]["invitation_status"]
          type: Database["public"]["Enums"]["invitation_type"]
        }
        Insert: {
          created_at?: string
          id?: number
          message?: string | null
          plan_id: string
          receiver_id: string
          sender_id: string
          status?: Database["public"]["Enums"]["invitation_status"]
          type?: Database["public"]["Enums"]["invitation_type"]
        }
        Update: {
          created_at?: string
          id?: number
          message?: string | null
          plan_id?: string
          receiver_id?: string
          sender_id?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          type?: Database["public"]["Enums"]["invitation_type"]
        }
        Relationships: [
          {
            foreignKeyName: "invitations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "invitations_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      plans: {
        Row: {
          categories: string[]
          created_at: string
          creator_id: string
          date: string | null
          description: string | null
          id: string
          image_url: string | null
          is_private: boolean
          location: string | null
          max_participants: number
          participants: string[]
          reports: number
          status: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at: string | null
        }
        Insert: {
          categories?: string[]
          created_at?: string
          creator_id: string
          date?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean
          location?: string | null
          max_participants?: number
          participants?: string[]
          reports?: number
          status?: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at?: string | null
        }
        Update: {
          categories?: string[]
          created_at?: string
          creator_id?: string
          date?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_private?: boolean
          location?: string | null
          max_participants?: number
          participants?: string[]
          reports?: number
          status?: Database["public"]["Enums"]["plan_status"]
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plans_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string | null
          created_at: string
          gender: Database["public"]["Enums"]["gender"] | null
          hobbies: string[]
          ig_username: string | null
          image_url: string | null
          languages: string[]
          phone: string | null
          residency: string | null
          user_id: string
          username: string
        }
        Insert: {
          bio?: string | null
          created_at?: string
          gender?: Database["public"]["Enums"]["gender"] | null
          hobbies?: string[]
          ig_username?: string | null
          image_url?: string | null
          languages?: string[]
          phone?: string | null
          residency?: string | null
          user_id: string
          username: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          gender?: Database["public"]["Enums"]["gender"] | null
          hobbies?: string[]
          ig_username?: string | null
          image_url?: string | null
          languages?: string[]
          phone?: string | null
          residency?: string | null
          user_id?: string
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: { p_invitation_id: number }
        Returns: {
          created_at: string
          id: number
          message: string | null
          plan_id: string
          receiver_id: string
          sender_id: string
          status: Database["public"]["Enums"]["invitation_status"]
          type: Database["public"]["Enums"]["invitation_type"]
        }
        SetofOptions: {
          from: "*"
          to: "invitations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      join_plan: {
        Args: { p_plan_id: string }
        Returns: {
          categories: string[]
          created_at: string
          creator_id: string
          date: string | null
          description: string | null
          id: string
          image_url: string | null
          is_private: boolean
          location: string | null
          max_participants: number
          participants: string[]
          reports: number
          status: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "plans"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      leave_plan: {
        Args: { p_plan_id: string }
        Returns: {
          categories: string[]
          created_at: string
          creator_id: string
          date: string | null
          description: string | null
          id: string
          image_url: string | null
          is_private: boolean
          location: string | null
          max_participants: number
          participants: string[]
          reports: number
          status: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "plans"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      report_plan: {
        Args: { p_plan_id: string }
        Returns: {
          categories: string[]
          created_at: string
          creator_id: string
          date: string | null
          description: string | null
          id: string
          image_url: string | null
          is_private: boolean
          location: string | null
          max_participants: number
          participants: string[]
          reports: number
          status: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "plans"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      gender: "Hombre" | "Mujer" | "Otro"
      invitation_status: "pending" | "accepted" | "rejected"
      invitation_type: "request" | "invite"
      plan_status: "activo" | "cancelado" | "completado"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      gender: ["Hombre", "Mujer", "Otro"],
      invitation_status: ["pending", "accepted", "rejected"],
      invitation_type: ["request", "invite"],
      plan_status: ["activo", "cancelado", "completado"],
    },
  },
} as const
