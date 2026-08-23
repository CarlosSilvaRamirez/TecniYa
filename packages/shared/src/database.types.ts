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
    PostgrestVersion: "14.15"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      disputes: {
        Row: {
          auto_rule_applied: string | null
          created_at: string
          description: string
          dispute_type: string
          id: string
          initiator_id: string
          job_id: string
          resolution: string | null
          status: Database["public"]["Enums"]["dispute_status"]
          updated_at: string
        }
        Insert: {
          auto_rule_applied?: string | null
          created_at?: string
          description: string
          dispute_type: string
          id?: string
          initiator_id: string
          job_id: string
          resolution?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Update: {
          auto_rule_applied?: string | null
          created_at?: string
          description?: string
          dispute_type?: string
          id?: string
          initiator_id?: string
          job_id?: string
          resolution?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_initiator_id_fkey"
            columns: ["initiator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          agreed_price: number
          arrived_at: string | null
          auto_confirm_deadline: string | null
          client_confirmed_at: string | null
          created_at: string
          finished_at: string | null
          id: string
          request_id: string
          result_photo_url: string | null
          technician_id: string
          updated_at: string
        }
        Insert: {
          agreed_price: number
          arrived_at?: string | null
          auto_confirm_deadline?: string | null
          client_confirmed_at?: string | null
          created_at?: string
          finished_at?: string | null
          id?: string
          request_id: string
          result_photo_url?: string | null
          technician_id: string
          updated_at?: string
        }
        Update: {
          agreed_price?: number
          arrived_at?: string | null
          auto_confirm_deadline?: string | null
          client_confirmed_at?: string | null
          created_at?: string
          finished_at?: string | null
          id?: string
          request_id?: string
          result_photo_url?: string | null
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_rankings: {
        Row: {
          commission_discount: number | null
          created_at: string
          id: string
          month: string
          rank_position: number
          score: number
          technician_id: string
          technician_of_month: boolean
          zone: string
        }
        Insert: {
          commission_discount?: number | null
          created_at?: string
          id?: string
          month: string
          rank_position: number
          score: number
          technician_id: string
          technician_of_month?: boolean
          zone: string
        }
        Update: {
          commission_discount?: number | null
          created_at?: string
          id?: string
          month?: string
          rank_position?: number
          score?: number
          technician_id?: string
          technician_of_month?: boolean
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_rankings_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_rankings_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          channel: Database["public"]["Enums"]["channel_type"]
          created_at: string
          error_message: string | null
          id: string
          payload: Json
          read_at: string | null
          recipient_id: string
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_status"]
          type: string
        }
        Insert: {
          channel?: Database["public"]["Enums"]["channel_type"]
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: Json
          read_at?: string | null
          recipient_id: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          type: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["channel_type"]
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: Json
          read_at?: string | null
          recipient_id?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_total: number
          created_at: string
          id: string
          job_id: string
          mp_payment_id: string | null
          mp_preference_id: string | null
          payment_method: string | null
          payout_id: string | null
          platform_fee: number
          status: Database["public"]["Enums"]["payment_status"]
          technician_amount: number
          updated_at: string
        }
        Insert: {
          amount_total: number
          created_at?: string
          id?: string
          job_id: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          payment_method?: string | null
          payout_id?: string | null
          platform_fee: number
          status?: Database["public"]["Enums"]["payment_status"]
          technician_amount: number
          updated_at?: string
        }
        Update: {
          amount_total?: number
          created_at?: string
          id?: string
          job_id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          payment_method?: string | null
          payout_id?: string | null
          platform_fee?: number
          status?: Database["public"]["Enums"]["payment_status"]
          technician_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payout_id_fkey"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "payouts"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          admin_marked_at: string | null
          amount: number
          created_at: string
          id: string
          jobs_count: number
          period_end: string | null
          period_start: string | null
          status: Database["public"]["Enums"]["payout_status"]
          technician_id: string
          updated_at: string
          yape_reference: string | null
        }
        Insert: {
          admin_marked_at?: string | null
          amount: number
          created_at?: string
          id?: string
          jobs_count?: number
          period_end?: string | null
          period_start?: string | null
          status?: Database["public"]["Enums"]["payout_status"]
          technician_id: string
          updated_at?: string
          yape_reference?: string | null
        }
        Update: {
          admin_marked_at?: string | null
          amount?: number
          created_at?: string
          id?: string
          jobs_count?: number
          period_end?: string | null
          period_start?: string | null
          status?: Database["public"]["Enums"]["payout_status"]
          technician_id?: string
          updated_at?: string
          yape_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payouts_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payouts_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          whatsapp_phone: string | null
        }
        Insert: {
          created_at?: string
          full_name: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Relationships: []
      }
      ratings: {
        Row: {
          client_id: string
          comment: string | null
          created_at: string
          double_weight: boolean
          id: string
          job_id: string
          score: number
          technician_id: string
        }
        Insert: {
          client_id: string
          comment?: string | null
          created_at?: string
          double_weight?: boolean
          id?: string
          job_id: string
          score: number
          technician_id: string
        }
        Update: {
          client_id?: string
          comment?: string | null
          created_at?: string
          double_weight?: boolean
          id?: string
          job_id?: string
          score?: number
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      request_offers: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          proposed_price: number | null
          request_id: string
          responded_at: string | null
          round_number: number
          status: Database["public"]["Enums"]["offer_status"]
          technician_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          proposed_price?: number | null
          request_id: string
          responded_at?: string | null
          round_number?: number
          status?: Database["public"]["Enums"]["offer_status"]
          technician_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          proposed_price?: number | null
          request_id?: string
          responded_at?: string | null
          round_number?: number
          status?: Database["public"]["Enums"]["offer_status"]
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_offers_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_offers_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          address: string
          ai_classified: boolean
          cancel_reason: string | null
          client_id: string
          created_at: string
          current_search_radius_meters: number
          description: string
          estimated_price_max: number | null
          estimated_price_min: number | null
          id: string
          location: unknown
          matching_round: number
          photos: string[] | null
          status: Database["public"]["Enums"]["request_status"]
          trade_id: string
          updated_at: string
          urgency: string | null
        }
        Insert: {
          address: string
          ai_classified?: boolean
          cancel_reason?: string | null
          client_id: string
          created_at?: string
          current_search_radius_meters?: number
          description: string
          estimated_price_max?: number | null
          estimated_price_min?: number | null
          id?: string
          location: unknown
          matching_round?: number
          photos?: string[] | null
          status?: Database["public"]["Enums"]["request_status"]
          trade_id: string
          updated_at?: string
          urgency?: string | null
        }
        Update: {
          address?: string
          ai_classified?: boolean
          cancel_reason?: string | null
          client_id?: string
          created_at?: string
          current_search_radius_meters?: number
          description?: string
          estimated_price_max?: number | null
          estimated_price_min?: number | null
          id?: string
          location?: unknown
          matching_round?: number
          photos?: string[] | null
          status?: Database["public"]["Enums"]["request_status"]
          trade_id?: string
          updated_at?: string
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      suspensions: {
        Row: {
          created_at: string
          id: string
          is_automatic: boolean
          reason: string
          technician_id: string
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_automatic?: boolean
          reason: string
          technician_id: string
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_automatic?: boolean
          reason?: string
          technician_id?: string
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suspensions_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suspensions_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_schedules: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          start_time: string
          technician_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          start_time: string
          technician_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          start_time?: string
          technician_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_schedules_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_schedules_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_trades: {
        Row: {
          created_at: string
          technician_id: string
          trade_id: string
        }
        Insert: {
          created_at?: string
          technician_id: string
          trade_id: string
        }
        Update: {
          created_at?: string
          technician_id?: string
          trade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_trades_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_trades_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_trades_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id"]
          },
        ]
      }
      technicians: {
        Row: {
          base_location: unknown
          bio: string | null
          coverage_radius_meters: number
          created_at: string
          dni: string | null
          dni_encrypted: string | null
          dni_hash: string | null
          dni_photo_url: string | null
          id: string
          is_available: boolean
          is_new: boolean
          jobs_completed: number
          onboarding_done: boolean
          payout_phone: string | null
          rating_avg: number
          rating_count: number
          rejection_reason: string | null
          selfie_url: string | null
          status: Database["public"]["Enums"]["tech_status"]
          updated_at: string
          weighted_rating: number
          years_experience: number
        }
        Insert: {
          base_location?: unknown
          bio?: string | null
          coverage_radius_meters?: number
          created_at?: string
          dni?: string | null
          dni_encrypted?: string | null
          dni_hash?: string | null
          dni_photo_url?: string | null
          id: string
          is_available?: boolean
          is_new?: boolean
          jobs_completed?: number
          onboarding_done?: boolean
          payout_phone?: string | null
          rating_avg?: number
          rating_count?: number
          rejection_reason?: string | null
          selfie_url?: string | null
          status?: Database["public"]["Enums"]["tech_status"]
          updated_at?: string
          weighted_rating?: number
          years_experience?: number
        }
        Update: {
          base_location?: unknown
          bio?: string | null
          coverage_radius_meters?: number
          created_at?: string
          dni?: string | null
          dni_encrypted?: string | null
          dni_hash?: string | null
          dni_photo_url?: string | null
          id?: string
          is_available?: boolean
          is_new?: boolean
          jobs_completed?: number
          onboarding_done?: boolean
          payout_phone?: string | null
          rating_avg?: number
          rating_count?: number
          rejection_reason?: string | null
          selfie_url?: string | null
          status?: Database["public"]["Enums"]["tech_status"]
          updated_at?: string
          weighted_rating?: number
          years_experience?: number
        }
        Relationships: [
          {
            foreignKeyName: "technicians_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      trades: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          price_range_max: number | null
          price_range_min: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          price_range_max?: number | null
          price_range_min?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          price_range_max?: number | null
          price_range_min?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          external_id: string
          id: string
          payload: Json
          processed_at: string
          source: string
        }
        Insert: {
          external_id: string
          id?: string
          payload: Json
          processed_at?: string
          source: string
        }
        Update: {
          external_id?: string
          id?: string
          payload?: Json
          processed_at?: string
          source?: string
        }
        Relationships: []
      }
    }
    Views: {
      technicians_public: {
        Row: {
          coverage_radius_meters: number | null
          full_name: string | null
          id: string | null
          is_new: boolean | null
          jobs_completed: number | null
          rating_avg: number | null
          rating_count: number | null
          status: Database["public"]["Enums"]["tech_status"] | null
          weighted_rating: number | null
        }
        Relationships: [
          {
            foreignKeyName: "technicians_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      aceptar_oferta: {
        Args: { p_offer_id: string; p_price: number }
        Returns: string
      }
      auto_confirmar_trabajos: { Args: never; Returns: number }
      avanzar_trabajo: {
        Args: { p_foto_url?: string; p_nuevo: string; p_request_id: string }
        Returns: undefined
      }
      cambiar_disponibilidad: {
        Args: { p_disponible: boolean }
        Returns: undefined
      }
      cancelar_solicitud: {
        Args: { p_motivo?: string; p_request_id: string }
        Returns: undefined
      }
      candidatos_para_solicitud: {
        Args: { p_radius_meters: number; p_request_id: string }
        Returns: {
          distance_meters: number
          technician_id: string
        }[]
      }
      confirmar_trabajo: {
        Args: { p_comment?: string; p_request_id: string; p_score: number }
        Returns: undefined
      }
      crear_solicitud: {
        Args: {
          p_address: string
          p_description: string
          p_lat: number
          p_lng: number
          p_trade_id: string
          p_urgency?: string
        }
        Returns: string
      }
      ejecutar_ronda_matching: {
        Args: { p_request_id: string }
        Returns: number
      }
      expirar_ofertas_vencidas: { Args: never; Returns: number }
      find_nearby_technicians: {
        Args: { p_radius_meters: number; p_request_id: string }
        Returns: {
          distance_meters: number
          technician_id: string
        }[]
      }
      generar_liquidaciones: { Args: never; Returns: number }
      guardar_perfil_tecnico: {
        Args: {
          p_bio: string
          p_dni: string
          p_experiencia: number
          p_lat: number
          p_lng: number
          p_payout_phone: string
          p_radio: number
          p_trade_ids: string[]
        }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      is_job_participant: { Args: { p_job_id: string }; Returns: boolean }
      marcar_liquidacion_pagada: {
        Args: { p_payout_id: string; p_referencia: string }
        Returns: undefined
      }
      marcar_notificaciones_leidas: {
        Args: { p_ids?: string[] }
        Returns: number
      }
      notificar: {
        Args: { p_payload?: Json; p_recipient_id: string; p_type: string }
        Returns: undefined
      }
      owns_request: { Args: { p_request_id: string }; Returns: boolean }
      puede_ver_perfil: { Args: { p_other_id: string }; Returns: boolean }
      rechazar_oferta: { Args: { p_offer_id: string }; Returns: undefined }
      revisar_tecnico: {
        Args: { p_aprobar: boolean; p_motivo?: string; p_technician_id: string }
        Returns: undefined
      }
      shares_job_with: { Args: { p_other_id: string }; Returns: boolean }
      was_offered_request: { Args: { p_request_id: string }; Returns: boolean }
      yasta_param: { Args: { p_clave: string }; Returns: number }
    }
    Enums: {
      channel_type: "push" | "whatsapp" | "email"
      dispute_status: "open" | "auto_resolved" | "escalated" | "resolved"
      notification_status: "pending" | "sent" | "failed"
      offer_status: "sent" | "accepted" | "rejected" | "expired"
      payment_status: "pending" | "paid" | "held" | "released" | "refunded"
      payout_status: "pending" | "paid"
      request_status:
        | "draft"
        | "submitted"
        | "matching"
        | "accepted"
        | "en_route"
        | "in_progress"
        | "completed"
        | "confirmed"
        | "paid_out"
        | "expired"
        | "cancelled"
        | "disputed"
        | "refunded"
        | "resolved"
      tech_status: "pending_review" | "approved" | "rejected" | "suspended"
      user_role: "client" | "technician" | "admin"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      channel_type: ["push", "whatsapp", "email"],
      dispute_status: ["open", "auto_resolved", "escalated", "resolved"],
      notification_status: ["pending", "sent", "failed"],
      offer_status: ["sent", "accepted", "rejected", "expired"],
      payment_status: ["pending", "paid", "held", "released", "refunded"],
      payout_status: ["pending", "paid"],
      request_status: [
        "draft",
        "submitted",
        "matching",
        "accepted",
        "en_route",
        "in_progress",
        "completed",
        "confirmed",
        "paid_out",
        "expired",
        "cancelled",
        "disputed",
        "refunded",
        "resolved",
      ],
      tech_status: ["pending_review", "approved", "rejected", "suspended"],
      user_role: ["client", "technician", "admin"],
    },
  },
} as const
