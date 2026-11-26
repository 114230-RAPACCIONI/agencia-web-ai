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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_corrections: {
        Row: {
          category: string | null
          created_at: string
          demo_id: string
          edited: boolean
          final: Json
          id: number
          original: Json
          reason: string | null
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          demo_id: string
          edited: boolean
          final: Json
          id?: never
          original: Json
          reason?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          demo_id?: string
          edited?: boolean
          final?: Json
          id?: never
          original?: Json
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_corrections_demo_id_fkey"
            columns: ["demo_id"]
            isOneToOne: true
            referencedRelation: "demos"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_lessons: {
        Row: {
          active: boolean
          bad_example: string | null
          category: string | null
          created_at: string
          good_example: string | null
          id: number
          rule: string
          source_correction_id: number | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          bad_example?: string | null
          category?: string | null
          created_at?: string
          good_example?: string | null
          id?: never
          rule: string
          source_correction_id?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          bad_example?: string | null
          category?: string | null
          created_at?: string
          good_example?: string | null
          id?: never
          rule?: string
          source_correction_id?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_lessons_source_correction_id_fkey"
            columns: ["source_correction_id"]
            isOneToOne: false
            referencedRelation: "ai_corrections"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          cost_usd: number
          created_at: string
          id: number
          input_tokens: number
          lead_id: string | null
          model: string
          output_tokens: number
          purpose: string
        }
        Insert: {
          cost_usd?: number
          created_at?: string
          id?: never
          input_tokens?: number
          lead_id?: string | null
          model: string
          output_tokens?: number
          purpose: string
        }
        Update: {
          cost_usd?: number
          created_at?: string
          id?: never
          input_tokens?: number
          lead_id?: string | null
          model?: string
          output_tokens?: number
          purpose?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "ai_usage_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          automation_paused: boolean
          id: boolean
          monthly_ai_budget_usd: number
          outreach_paused: boolean
          updated_at: string
        }
        Insert: {
          automation_paused?: boolean
          id?: boolean
          monthly_ai_budget_usd?: number
          outreach_paused?: boolean
          updated_at?: string
        }
        Update: {
          automation_paused?: boolean
          id?: boolean
          monthly_ai_budget_usd?: number
          outreach_paused?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      approvals: {
        Row: {
          consumed_at: string | null
          decided_at: string | null
          decided_by: string | null
          demo_id: string | null
          expires_at: string
          id: string
          kind: string
          lead_id: string
          message_id: string | null
          payload_hash: string
          project_id: string | null
          requested_at: string
          status: string
        }
        Insert: {
          consumed_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          demo_id?: string | null
          expires_at?: string
          id?: string
          kind: string
          lead_id: string
          message_id?: string | null
          payload_hash: string
          project_id?: string | null
          requested_at?: string
          status?: string
        }
        Update: {
          consumed_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          demo_id?: string | null
          expires_at?: string
          id?: string
          kind?: string
          lead_id?: string
          message_id?: string | null
          payload_hash?: string
          project_id?: string | null
          requested_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_demo_id_fkey"
            columns: ["demo_id"]
            isOneToOne: false
            referencedRelation: "demos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "approvals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: number
          metadata: Json
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: never
          metadata?: Json
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          metadata?: Json
        }
        Relationships: []
      }
      automation_runs: {
        Row: {
          audited: number
          campaign_id: string | null
          cost_usd: number
          error: string | null
          finished_at: string | null
          found: number
          id: number
          inserted: number
          prepared: number
          started_at: string
          status: string
        }
        Insert: {
          audited?: number
          campaign_id?: string | null
          cost_usd?: number
          error?: string | null
          finished_at?: string | null
          found?: number
          id?: never
          inserted?: number
          prepared?: number
          started_at?: string
          status?: string
        }
        Update: {
          audited?: number
          campaign_id?: string | null
          cost_usd?: number
          error?: string | null
          finished_at?: string | null
          found?: number
          id?: never
          inserted?: number
          prepared?: number
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          active: boolean
          category: string
          city: string
          country_code: string
          created_at: string
          daily_new_leads: number
          daily_prepare: number
          daily_site_audits: number
          id: string
          last_run_at: string | null
          min_score: number
          name: string
          province_code: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          category: string
          city: string
          country_code?: string
          created_at?: string
          daily_new_leads?: number
          daily_prepare?: number
          daily_site_audits?: number
          id?: string
          last_run_at?: string | null
          min_score?: number
          name: string
          province_code?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          city?: string
          country_code?: string
          created_at?: string
          daily_new_leads?: number
          daily_prepare?: number
          daily_site_audits?: number
          id?: string
          last_run_at?: string | null
          min_score?: number
          name?: string
          province_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          channel: string
          created_at: string
          id: string
          lead_id: string
          updated_at: string
        }
        Insert: {
          channel: string
          created_at?: string
          id?: string
          lead_id: string
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          lead_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      demos: {
        Row: {
          ai_draft: Json | null
          content: Json
          custom_page: string | null
          design_spec: Json | null
          created_at: string
          expires_at: string | null
          first_viewed_at: string | null
          id: string
          lane: string
          last_viewed_at: string | null
          lead_id: string
          live_slug: string | null
          preview_token_hash: string | null
          public_slug: string | null
          published_at: string | null
          status: string
          template: string | null
          updated_at: string
          view_count: number
        }
        Insert: {
          ai_draft?: Json | null
          content?: Json
          custom_page?: string | null
          design_spec?: Json | null
          created_at?: string
          expires_at?: string | null
          first_viewed_at?: string | null
          id?: string
          lane?: string
          last_viewed_at?: string | null
          lead_id: string
          live_slug?: string | null
          preview_token_hash?: string | null
          public_slug?: string | null
          published_at?: string | null
          status?: string
          template?: string | null
          updated_at?: string
          view_count?: number
        }
        Update: {
          ai_draft?: Json | null
          content?: Json
          custom_page?: string | null
          design_spec?: Json | null
          created_at?: string
          expires_at?: string | null
          first_viewed_at?: string | null
          id?: string
          lane?: string
          last_viewed_at?: string | null
          lead_id?: string
          live_slug?: string | null
          preview_token_hash?: string | null
          public_slug?: string | null
          published_at?: string | null
          status?: string
          template?: string | null
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "demos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "demos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_research: {
        Row: {
          created_at: string
          data: Json
          id: string
          lead_id: string
          model: string | null
          sources: Json
        }
        Insert: {
          created_at?: string
          data?: Json
          id?: string
          lead_id: string
          model?: string | null
          sources?: Json
        }
        Update: {
          created_at?: string
          data?: Json
          id?: string
          lead_id?: string
          model?: string | null
          sources?: Json
        }
        Relationships: [
          {
            foreignKeyName: "lead_research_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "lead_research_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string | null
          business_name: string
          campaign_id: string | null
          category: string | null
          city: string | null
          country_code: string
          created_at: string
          domain: string | null
          email: string | null
          google_place_id: string | null
          has_website: boolean | null
          id: string
          lat: number | null
          lon: number | null
          meeting_at: string | null
          notes: string | null
          osm_id: string | null
          overture_id: string | null
          phone: string | null
          region: string | null
          score: number | null
          source: string
          source_record: Json | null
          status: string
          updated_at: string
          website_url: string | null
        }
        Insert: {
          address?: string | null
          business_name: string
          campaign_id?: string | null
          category?: string | null
          city?: string | null
          country_code?: string
          created_at?: string
          domain?: string | null
          email?: string | null
          google_place_id?: string | null
          has_website?: boolean | null
          id?: string
          lat?: number | null
          lon?: number | null
          meeting_at?: string | null
          notes?: string | null
          osm_id?: string | null
          overture_id?: string | null
          phone?: string | null
          region?: string | null
          score?: number | null
          source?: string
          source_record?: Json | null
          status?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          address?: string | null
          business_name?: string
          campaign_id?: string | null
          category?: string | null
          city?: string | null
          country_code?: string
          created_at?: string
          domain?: string | null
          email?: string | null
          google_place_id?: string | null
          has_website?: boolean | null
          id?: string
          lat?: number | null
          lon?: number | null
          meeting_at?: string | null
          notes?: string | null
          osm_id?: string | null
          overture_id?: string | null
          phone?: string | null
          region?: string | null
          score?: number | null
          source?: string
          source_record?: Json | null
          status?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          body_hash: string
          confirmed_at: string | null
          conversation_id: string
          created_at: string
          direction: string
          followup_number: number | null
          handled_at: string | null
          id: string
          provider: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: string
          updated_at: string
          variant: string | null
        }
        Insert: {
          body: string
          body_hash?: string
          confirmed_at?: string | null
          conversation_id: string
          created_at?: string
          direction: string
          followup_number?: number | null
          handled_at?: string | null
          id?: string
          provider?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          variant?: string | null
        }
        Update: {
          body?: string
          body_hash?: string
          confirmed_at?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          followup_number?: number | null
          handled_at?: string | null
          id?: string
          provider?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      observations: {
        Row: {
          confidence: string
          evidence_url: string | null
          id: string
          lead_id: string
          observed_at: string
          signal_code: string
          value_bool: boolean | null
          value_num: number | null
          value_text: string | null
        }
        Insert: {
          confidence: string
          evidence_url?: string | null
          id?: string
          lead_id: string
          observed_at?: string
          signal_code: string
          value_bool?: boolean | null
          value_num?: number | null
          value_text?: string | null
        }
        Update: {
          confidence?: string
          evidence_url?: string | null
          id?: string
          lead_id?: string
          observed_at?: string
          signal_code?: string
          value_bool?: boolean | null
          value_num?: number | null
          value_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "observations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "observations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "observations_signal_code_fkey"
            columns: ["signal_code"]
            isOneToOne: false
            referencedRelation: "signal_codes"
            referencedColumns: ["code"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_admin: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          is_admin?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_admin?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          currency: string
          id: string
          lead_id: string
          name: string
          notes: string | null
          price_amount: number | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          lead_id: string
          name: string
          notes?: string | null
          price_amount?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          lead_id?: string
          name?: string
          notes?: string | null
          price_amount?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead_funnel"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_codes: {
        Row: {
          code: string
          label: string
          value_kind: string
        }
        Insert: {
          code: string
          label: string
          value_kind: string
        }
        Update: {
          code?: string
          label?: string
          value_kind?: string
        }
        Relationships: []
      }
      suppression_list: {
        Row: {
          created_at: string
          id: string
          kind: string
          reason: string | null
          value_hash: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          reason?: string | null
          value_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          reason?: string | null
          value_hash?: string
        }
        Relationships: []
      }
    }
    Views: {
      lead_funnel: {
        Row: {
          approved: boolean | null
          campaign_id: string | null
          category: string | null
          contactable: boolean | null
          created_at: string | null
          demo_opened: boolean | null
          lead_id: string | null
          meeting: boolean | null
          replied: boolean | null
          sent: boolean | null
          template: string | null
          variant: string | null
          won: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      decide_demo_approval: {
        Args: { p_approve: boolean; p_demo_id: string }
        Returns: undefined
      }
      decide_terms_approval: {
        Args: { p_approve: boolean; p_project_id: string }
        Returns: undefined
      }
      funnel_by: {
        Args: { p_dimension: string; p_since?: string }
        Returns: {
          approved: number
          contactable: number
          demo_opened: number
          found: number
          key: string
          label: string
          meeting: number
          replied: number
          sent: number
          won: number
        }[]
      }
      get_published_demo: { Args: { p_token: string }; Returns: Json }
      record_ai_usage: {
        Args: {
          p_cost_usd: number
          p_input_tokens: number
          p_lead_id: string
          p_model: string
          p_output_tokens: number
          p_purpose: string
        }
        Returns: undefined
      }
      record_demo_view: { Args: { p_token: string }; Returns: undefined }
      record_demo_view_slug: { Args: { p_slug: string }; Returns: undefined }
      request_demo_approval: { Args: { p_demo_id: string }; Returns: string }
      request_terms_approval: {
        Args: { p_project_id: string }
        Returns: string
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
