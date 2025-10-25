import type { Database } from "@fall-activities/types";
/**
 * Creates a Supabase client with service role key for backend operations.
 * This client bypasses Row Level Security (RLS) and should only be used
 * in trusted backend code.
 */
export declare function createSupabaseClient(): import("@supabase/supabase-js").SupabaseClient<Database, "public", "public", {
    Tables: {
        activities: {
            Row: {
                created_at: string;
                emoji: string;
                id: string;
                is_active: boolean;
                name: string;
                prompt_template: string;
            };
            Insert: {
                created_at?: string;
                emoji: string;
                id?: string;
                is_active?: boolean;
                name: string;
                prompt_template: string;
            };
            Update: {
                created_at?: string;
                emoji?: string;
                id?: string;
                is_active?: boolean;
                name?: string;
                prompt_template?: string;
            };
            Relationships: [];
        };
        comments: {
            Row: {
                content: string;
                created_at: string;
                id: string;
                image_id: string;
                profile_id: string;
                updated_at: string;
            };
            Insert: {
                content: string;
                created_at?: string;
                id?: string;
                image_id: string;
                profile_id: string;
                updated_at?: string;
            };
            Update: {
                content?: string;
                created_at?: string;
                id?: string;
                image_id?: string;
                profile_id?: string;
                updated_at?: string;
            };
            Relationships: [{
                foreignKeyName: "comments_image_id_fkey";
                columns: ["image_id"];
                isOneToOne: false;
                referencedRelation: "generated_images";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "comments_profile_id_fkey";
                columns: ["profile_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }];
        };
        friendships: {
            Row: {
                created_at: string;
                friend_id: string;
                id: string;
                status: Database["public"]["Enums"]["friendship_status"];
                user_id: string;
            };
            Insert: {
                created_at?: string;
                friend_id: string;
                id?: string;
                status?: Database["public"]["Enums"]["friendship_status"];
                user_id: string;
            };
            Update: {
                created_at?: string;
                friend_id?: string;
                id?: string;
                status?: Database["public"]["Enums"]["friendship_status"];
                user_id?: string;
            };
            Relationships: [{
                foreignKeyName: "friendships_friend_id_fkey";
                columns: ["friend_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "friendships_user_id_fkey";
                columns: ["user_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }];
        };
        generated_images: {
            Row: {
                activity_id: string;
                created_at: string;
                creator_id: string;
                generation_method: string | null;
                generation_type: Database["public"]["Enums"]["generation_type"];
                id: string;
                image_url: string;
                is_public: boolean;
                prompt: string;
                scene_description: string | null;
                scene_image_url: string | null;
                scene_location: string | null;
                scene_reference_id: number | null;
            };
            Insert: {
                activity_id: string;
                created_at?: string;
                creator_id: string;
                generation_method?: string | null;
                generation_type?: Database["public"]["Enums"]["generation_type"];
                id?: string;
                image_url: string;
                is_public?: boolean;
                prompt: string;
                scene_description?: string | null;
                scene_image_url?: string | null;
                scene_location?: string | null;
                scene_reference_id?: number | null;
            };
            Update: {
                activity_id?: string;
                created_at?: string;
                creator_id?: string;
                generation_method?: string | null;
                generation_type?: Database["public"]["Enums"]["generation_type"];
                id?: string;
                image_url?: string;
                is_public?: boolean;
                prompt?: string;
                scene_description?: string | null;
                scene_image_url?: string | null;
                scene_location?: string | null;
                scene_reference_id?: number | null;
            };
            Relationships: [{
                foreignKeyName: "generated_images_activity_id_fkey";
                columns: ["activity_id"];
                isOneToOne: false;
                referencedRelation: "activities";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "generated_images_creator_id_fkey";
                columns: ["creator_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }];
        };
        image_participants: {
            Row: {
                created_at: string;
                id: string;
                image_id: string;
                profile_id: string;
            };
            Insert: {
                created_at?: string;
                id?: string;
                image_id: string;
                profile_id: string;
            };
            Update: {
                created_at?: string;
                id?: string;
                image_id?: string;
                profile_id?: string;
            };
            Relationships: [{
                foreignKeyName: "image_participants_image_id_fkey";
                columns: ["image_id"];
                isOneToOne: false;
                referencedRelation: "generated_images";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "image_participants_profile_id_fkey";
                columns: ["profile_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }];
        };
        likes: {
            Row: {
                created_at: string;
                id: string;
                image_id: string;
                profile_id: string;
            };
            Insert: {
                created_at?: string;
                id?: string;
                image_id: string;
                profile_id: string;
            };
            Update: {
                created_at?: string;
                id?: string;
                image_id?: string;
                profile_id?: string;
            };
            Relationships: [{
                foreignKeyName: "likes_image_id_fkey";
                columns: ["image_id"];
                isOneToOne: false;
                referencedRelation: "generated_images";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "likes_profile_id_fkey";
                columns: ["profile_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }];
        };
        profiles: {
            Row: {
                avatar_url: string | null;
                bio: string | null;
                clerk_user_id: string;
                created_at: string;
                display_name: string;
                id: string;
                updated_at: string;
                username: string;
            };
            Insert: {
                avatar_url?: string | null;
                bio?: string | null;
                clerk_user_id: string;
                created_at?: string;
                display_name: string;
                id?: string;
                updated_at?: string;
                username: string;
            };
            Update: {
                avatar_url?: string | null;
                bio?: string | null;
                clerk_user_id?: string;
                created_at?: string;
                display_name?: string;
                id?: string;
                updated_at?: string;
                username?: string;
            };
            Relationships: [];
        };
        source_photos: {
            Row: {
                id: string;
                is_primary: boolean;
                profile_id: string;
                storage_path: string;
                uploaded_at: string;
                url: string;
            };
            Insert: {
                id?: string;
                is_primary?: boolean;
                profile_id: string;
                storage_path: string;
                uploaded_at?: string;
                url: string;
            };
            Update: {
                id?: string;
                is_primary?: boolean;
                profile_id?: string;
                storage_path?: string;
                uploaded_at?: string;
                url?: string;
            };
            Relationships: [{
                foreignKeyName: "source_photos_profile_id_fkey";
                columns: ["profile_id"];
                isOneToOne: false;
                referencedRelation: "profiles";
                referencedColumns: ["id"];
            }];
        };
    };
    Views: { [_ in never]: never; };
    Functions: { [_ in never]: never; };
    Enums: {
        friendship_status: "pending" | "accepted" | "blocked";
        generation_type: "manual" | "suggested";
    };
    CompositeTypes: { [_ in never]: never; };
}, {
    PostgrestVersion: "13.0.5";
}>;
//# sourceMappingURL=supabase.d.ts.map