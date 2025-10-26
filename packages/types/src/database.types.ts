export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      friend_edges: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          friend_id: string
          id: string
          owner_id: string
          status: Database["public"]["Enums"]["friendship_status"] | null
          updated_at: string | null
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          friend_id: string
          id?: string
          owner_id: string
          status?: Database["public"]["Enums"]["friendship_status"] | null
          updated_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          friend_id?: string
          id?: string
          owner_id?: string
          status?: Database["public"]["Enums"]["friendship_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "friend_edges_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_edges_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_images: {
        Row: {
          activity_id: string
          created_at: string
          creator_id: string
          generation_method: string | null
          id: string
          image_url: string
          is_public: boolean
          prompt: string
          scene_description: string | null
          scene_image_url: string | null
          scene_location: string | null
          scene_reference_id: number | null
        }
        Insert: {
          activity_id: string
          created_at?: string
          creator_id: string
          generation_method?: string | null
          id?: string
          image_url: string
          is_public?: boolean
          prompt: string
          scene_description?: string | null
          scene_image_url?: string | null
          scene_location?: string | null
          scene_reference_id?: number | null
        }
        Update: {
          activity_id?: string
          created_at?: string
          creator_id?: string
          generation_method?: string | null
          id?: string
          image_url?: string
          is_public?: boolean
          prompt?: string
          scene_description?: string | null
          scene_image_url?: string | null
          scene_location?: string | null
          scene_reference_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "generated_images_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_assets: {
        Row: {
          created_at: string | null
          id: string
          public_url: string | null
          request_id: string
          scene_snapshot: Json | null
          storage_path: string
          updated_at: string | null
          visibility: Database["public"]["Enums"]["asset_visibility"] | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          public_url?: string | null
          request_id: string
          scene_snapshot?: Json | null
          storage_path: string
          updated_at?: string | null
          visibility?: Database["public"]["Enums"]["asset_visibility"] | null
        }
        Update: {
          created_at?: string | null
          id?: string
          public_url?: string | null
          request_id?: string
          scene_snapshot?: Json | null
          storage_path?: string
          updated_at?: string | null
          visibility?: Database["public"]["Enums"]["asset_visibility"] | null
        }
        Relationships: [
          {
            foreignKeyName: "generation_assets_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "generation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_participants: {
        Row: {
          added_at: string | null
          id: string
          profile_id: string
          request_id: string
          role: Database["public"]["Enums"]["participant_role"] | null
        }
        Insert: {
          added_at?: string | null
          id?: string
          profile_id: string
          request_id: string
          role?: Database["public"]["Enums"]["participant_role"] | null
        }
        Update: {
          added_at?: string | null
          id?: string
          profile_id?: string
          request_id?: string
          role?: Database["public"]["Enums"]["participant_role"] | null
        }
        Relationships: [
          {
            foreignKeyName: "generation_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_participants_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "generation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_requests: {
        Row: {
          completed_at: string | null
          created_at: string | null
          creator_id: string
          custom_prompt: string | null
          failure_reason: string | null
          id: string
          model_variant_id: string | null
          primary_photo_id: string | null
          prompt_template_id: string | null
          requested_at: string | null
          status:
            | Database["public"]["Enums"]["generation_request_status"]
            | null
          theme_id: string | null
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          creator_id: string
          custom_prompt?: string | null
          failure_reason?: string | null
          id?: string
          model_variant_id?: string | null
          primary_photo_id?: string | null
          prompt_template_id?: string | null
          requested_at?: string | null
          status?:
            | Database["public"]["Enums"]["generation_request_status"]
            | null
          theme_id?: string | null
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          creator_id?: string
          custom_prompt?: string | null
          failure_reason?: string | null
          id?: string
          model_variant_id?: string | null
          primary_photo_id?: string | null
          prompt_template_id?: string | null
          requested_at?: string | null
          status?:
            | Database["public"]["Enums"]["generation_request_status"]
            | null
          theme_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generation_requests_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_requests_model_variant_id_fkey"
            columns: ["model_variant_id"]
            isOneToOne: false
            referencedRelation: "model_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_requests_primary_photo_id_fkey"
            columns: ["primary_photo_id"]
            isOneToOne: false
            referencedRelation: "selfies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_requests_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
        ]
      }
      model_variants: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          provider: string
          rollout_weight: number | null
          settings: Json | null
          updated_at: string | null
          version: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          provider: string
          rollout_weight?: number | null
          settings?: Json | null
          updated_at?: string | null
          version: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          provider?: string
          rollout_weight?: number | null
          settings?: Json | null
          updated_at?: string | null
          version?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          clerk_user_id: string
          created_at: string
          display_name: string
          id: string
          updated_at: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          clerk_user_id: string
          created_at?: string
          display_name: string
          id?: string
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          clerk_user_id?: string
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      selfies: {
        Row: {
          captured_at: string | null
          created_at: string | null
          expires_at: string | null
          id: string
          is_primary: boolean | null
          profile_id: string
          status: Database["public"]["Enums"]["photo_status"] | null
          storage_path: string
          updated_at: string | null
        }
        Insert: {
          captured_at?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_primary?: boolean | null
          profile_id: string
          status?: Database["public"]["Enums"]["photo_status"] | null
          storage_path: string
          updated_at?: string | null
        }
        Update: {
          captured_at?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_primary?: boolean | null
          profile_id?: string
          status?: Database["public"]["Enums"]["photo_status"] | null
          storage_path?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "selfies_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      themes: {
        Row: {
          available_from: string | null
          available_until: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          prompt_template: string
          slug: string
          updated_at: string
        }
        Insert: {
          available_from?: string | null
          available_until?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          prompt_template: string
          slug: string
          updated_at?: string
        }
        Update: {
          available_from?: string | null
          available_until?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          prompt_template?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_id: { Args: never; Returns: string }
    }
    Enums: {
      asset_visibility: "private" | "shared"
      friendship_status: "pending" | "accepted" | "blocked"
      generation_request_status:
        | "queued"
        | "processing"
        | "failed"
        | "completed"
      participant_role: "owner" | "friend"
      photo_status: "active" | "purged"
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
      asset_visibility: ["private", "shared"],
      friendship_status: ["pending", "accepted", "blocked"],
      generation_request_status: [
        "queued",
        "processing",
        "failed",
        "completed",
      ],
      participant_role: ["owner", "friend"],
      photo_status: ["active", "purged"],
    },
  },
} as const
