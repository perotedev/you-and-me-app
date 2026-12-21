
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "celebration_emails": {
                  Row: {
                    "couple_id": string,"local_date": string,"sent_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"local_date": string,"sent_at"?: string,"user_id": string
                  }
                  Update: {
                    "couple_id"?: string,"local_date"?: string,"sent_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "celebration_emails_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"celebration_pushes": {
                  Row: {
                    "couple_id": string,"local_date": string,"sent_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"local_date": string,"sent_at"?: string,"user_id": string
                  }
                  Update: {
                    "couple_id"?: string,"local_date"?: string,"sent_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "celebration_pushes_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"chapters": {
                  Row: {
                    "couple_id": string,"created_at": string,"created_by": string | null,"id": string,"kind": string,"started_on": string,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind": string,"started_on": string,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "couple_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: string,"started_on"?: string,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapters_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"couple_invites": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"code_hash": string,"couple_id": string,"created_at": string,"created_by": string | null,"email": string | null,"expires_at": string,"id": string,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"code_hash": string,"couple_id": string,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"expires_at": string,"id"?: string,"revoked_at"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"code_hash"?: string,"couple_id"?: string,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"expires_at"?: string,"id"?: string,"revoked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "couple_invites_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"couple_members": {
                  Row: {
                    "couple_id": string,"joined_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"joined_at"?: string,"user_id": string
                  }
                  Update: {
                    "couple_id"?: string,"joined_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "couple_members_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"couples": {
                  Row: {
                    "counter_chapter_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"deleted_by": string | null,"former_partner_id": string | null,"id": string,"name": string,"partner_joined_at": string | null,"started_on": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "counter_chapter_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"deleted_by"?: string | null,"former_partner_id"?: string | null,"id"?: string,"name": string,"partner_joined_at"?: string | null,"started_on": string,"updated_at"?: string
                  }
                  Update: {
                    "counter_chapter_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"deleted_by"?: string | null,"former_partner_id"?: string | null,"id"?: string,"name"?: string,"partner_joined_at"?: string | null,"started_on"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "couples_counter_chapter_id_fkey"
      columns: ["counter_chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    }
                  ]
                },"drive_connections": {
                  Row: {
                    "connected_at": string,"connected_by": string | null,"couple_id": string,"disconnected_at": string | null,"folder_id": string,"google_account": string,"id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "connected_at"?: string,"connected_by"?: string | null,"couple_id": string,"disconnected_at"?: string | null,"folder_id": string,"google_account": string,"id"?: string,"status": string
                  }
                  Update: {
                    "connected_at"?: string,"connected_by"?: string | null,"couple_id"?: string,"disconnected_at"?: string | null,"folder_id"?: string,"google_account"?: string,"id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "drive_connections_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"invite_attempts": {
                  Row: {
                    "attempted_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempted_at"?: string,"user_id": string
                  }
                  Update: {
                    "attempted_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"media": {
                  Row: {
                    "byte_size": number,"couple_id": string,"created_at": string,"drive_connection_id": string | null,"height": number,"id": string,"kind": string,"milestone_id": string | null,"mime_type": string,"moment_id": string | null,"status": string,"storage_key": string,"storage_provider": string,"taken_at": string | null,"thumb_byte_size": number,"thumb_key": string,"uploaded_by": string | null,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "byte_size": number,"couple_id": string,"created_at"?: string,"drive_connection_id"?: string | null,"height": number,"id"?: string,"kind"?: string,"milestone_id"?: string | null,"mime_type": string,"moment_id"?: string | null,"status"?: string,"storage_key": string,"storage_provider": string,"taken_at"?: string | null,"thumb_byte_size": number,"thumb_key": string,"uploaded_by"?: string | null,"width": number
                  }
                  Update: {
                    "byte_size"?: number,"couple_id"?: string,"created_at"?: string,"drive_connection_id"?: string | null,"height"?: number,"id"?: string,"kind"?: string,"milestone_id"?: string | null,"mime_type"?: string,"moment_id"?: string | null,"status"?: string,"storage_key"?: string,"storage_provider"?: string,"taken_at"?: string | null,"thumb_byte_size"?: number,"thumb_key"?: string,"uploaded_by"?: string | null,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_drive_connection_id_fkey"
      columns: ["drive_connection_id"]
isOneToOne: false
      referencedRelation: "drive_connections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_milestone_id_fkey"
      columns: ["milestone_id"]
isOneToOne: false
      referencedRelation: "milestones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_moment_id_fkey"
      columns: ["moment_id"]
isOneToOne: false
      referencedRelation: "moments"
      referencedColumns: ["id"]
    }
                  ]
                },"milestones": {
                  Row: {
                    "couple_id": string,"created_at": string,"created_by": string | null,"happened_on": string,"id": string,"kind": string,"note": string | null,"search_text": string | null,"search_vector": unknown,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"created_at"?: string,"created_by"?: string | null,"happened_on": string,"id"?: string,"kind": string,"note"?: string | null,"search_text"?: never,"search_vector"?: never,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "couple_id"?: string,"created_at"?: string,"created_by"?: string | null,"happened_on"?: string,"id"?: string,"kind"?: string,"note"?: string | null,"search_text"?: never,"search_vector"?: never,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "milestones_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"moments": {
                  Row: {
                    "couple_id": string,"created_at": string,"created_by": string | null,"description": string | null,"ended_on": string | null,"happened_on": string,"id": string,"language": string,"place": string | null,"search_text": string | null,"search_vector": unknown,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"ended_on"?: string | null,"happened_on": string,"id"?: string,"language": string,"place"?: string | null,"search_text"?: never,"search_vector"?: never,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "couple_id"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"ended_on"?: string | null,"happened_on"?: string,"id"?: string,"language"?: string,"place"?: string | null,"search_text"?: never,"search_vector"?: never,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moments_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"avatar_url": string | null,"celebrate_monthiversary": boolean,"celebration_email": boolean,"country": string | null,"created_at": string,"display_name": string,"gender": string | null,"id": string,"locale": string,"time_zone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"avatar_url"?: string | null,"celebrate_monthiversary"?: boolean,"celebration_email"?: boolean,"country"?: string | null,"created_at"?: string,"display_name"?: string,"gender"?: string | null,"id": string,"locale"?: string,"time_zone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"avatar_url"?: string | null,"celebrate_monthiversary"?: boolean,"celebration_email"?: boolean,"country"?: string | null,"created_at"?: string,"display_name"?: string,"gender"?: string | null,"id"?: string,"locale"?: string,"time_zone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"couple_id": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"couple_id": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"couple_id"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invite":
{ Args: { "code": string }; Returns: string
                           },
"avatar_path_owner":
{ Args: { "path": string }; Returns: string
                           },
"cancel_invite":
{ Args: { "couple_id": string }; Returns: undefined
                           },
"celebration_push_recipients":
{ Args: Record<PropertyKey, never>; Returns: {
              "celebrate_monthiversary": boolean,"country": string,"couple_id": string,"locale": string,"time_zone": string,"user_id": string
            }[]
                           },
"celebration_recipients":
{ Args: Record<PropertyKey, never>; Returns: {
              "celebrate_monthiversary": boolean,"country": string,"couple_id": string,"email": string,"locale": string,"time_zone": string,"user_id": string
            }[]
                           },
"create_couple":
{ Args: { "name": string,"stage"?: string,"started_on": string }; Returns: string
                           },
"create_invite":
{ Args: { "couple_id": string,"email"?: string }; Returns: {
              "code": string,"expires_at": string,"invite_id": string
            }[]
                           },
"drive_disconnect":
{ Args: { "connection_id": string }; Returns: undefined
                           },
"drive_forget_token":
{ Args: { "connection_id": string }; Returns: undefined
                           },
"drive_store_token":
{ Args: { "connection_id": string,"token": string }; Returns: undefined
                           },
"drive_token":
{ Args: { "connection_id": string }; Returns: string
                           },
"expired_deleted_couples":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"gallery_page":
{ Args: { "before_at"?: string,"before_id"?: string,"before_on"?: string,"page_size"?: number,"target_couple": string }; Returns: {
              "available": boolean,"created_at": string,"entry_ended_on": string,"entry_happened_on": string,"entry_title": string,"height": number,"id": string,"milestone_id": string,"milestone_kind": string,"moment_id": string,"sort_at": string,"sort_on": string,"storage_key": string,"storage_provider": string,"taken_at": string,"thumb_key": string,"uploaded_by": string,"width": number
            }[]
                           },
"is_couple_member":
{ Args: { "target": string }; Returns: boolean
                           },
"leave_couple":
{ Args: { "couple_id": string }; Returns: string
                           },
"leave_couple_as":
{ Args: { "couple_id": string,"user_id": string }; Returns: string
                           },
"media_path_couple":
{ Args: { "path": string }; Returns: string
                           },
"media_usage":
{ Args: { "target": string }; Returns: number
                           },
"my_deleted_couple":
{ Args: Record<PropertyKey, never>; Returns: {
              "deleted_at": string,"id": string,"name": string,"restore_until": string
            }[]
                           },
"normalize_invite_code":
{ Args: { "code": string }; Returns: string
                           },
"normalize_locale":
{ Args: { "value": string }; Returns: string
                           },
"prepare_account_deletion":
{ Args: { "user_id": string }; Returns: string[]
                           },
"purge_couple":
{ Args: { "couple_id": string,"immediate"?: boolean }; Returns: boolean
                           },
"request_celebrations":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"request_couple_purge":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"reserve_media":
{ Args: { "files": Json,"quota": number,"target_milestone": string,"target_moment": string,"uploader": string }; Returns: {
              "drive_connection_id": string,"folder_id": string,"media_id": string,"storage_key": string,"storage_provider": string,"thumb_key": string
            }[]
                           },
"restore_couple":
{ Args: { "couple_id": string }; Returns: string
                           },
"search_config":
{ Args: { "language": string }; Returns: unknown
                           },
"search_story":
{ Args: { "chapter_from"?: string,"chapter_to"?: string,"entry_type"?: string,"from_on"?: string,"milestone_kinds"?: (string)[],"query"?: string,"target_couple": string,"to_on"?: string,"with_photos"?: boolean }; Returns: {
              "happened_on": string,"id": string,"kind": string,"rank": number
            }[]
                           },
"search_unaccent":
{ Args: { "value": string }; Returns: string
                           },
"set_counter_start":
{ Args: { "chapter_id"?: string,"couple_id": string }; Returns: undefined
                           },
"shares_couple_with":
{ Args: { "other": string }; Returns: boolean
                           },
"update_couple":
{ Args: { "couple_id": string,"name": string,"started_on": string }; Returns: undefined
                           },
"validate_couple_details":
{ Args: { "name": string,"started_on": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
