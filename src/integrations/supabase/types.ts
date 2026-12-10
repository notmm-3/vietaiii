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
      account_activity: {
        Row: {
          created_at: string
          detail: string
          device: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string
          device?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string
          device?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      account_notice_templates: {
        Row: {
          enabled: boolean
          kind: string
          message: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          kind: string
          message: string
          title: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          kind?: string
          message?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      account_restrictions: {
        Row: {
          cashout_enabled: boolean
          cashout_reason: string
          updated_at: string
          user_id: string
          withdrawal_reason: string
          withdrawals_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          cashout_enabled?: boolean
          cashout_reason?: string
          updated_at?: string
          user_id: string
          withdrawal_reason?: string
          withdrawals_enabled?: boolean
        }
        Update: {
          cashout_enabled?: boolean
          cashout_reason?: string
          updated_at?: string
          user_id?: string
          withdrawal_reason?: string
          withdrawals_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "account_restrictions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      account_signup_links: {
        Row: {
          agent_id: string | null
          created_at: string
          email: string | null
          enabled: boolean
          expires_at: string
          kind: string
          token: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          created_at?: string
          email?: string | null
          enabled?: boolean
          expires_at?: string
          kind: string
          token?: string
        }
        Update: {
          agent_id?: string | null
          created_at?: string
          email?: string | null
          enabled?: boolean
          expires_at?: string
          kind?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_signup_links_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agent_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      agent_accounts: {
        Row: {
          created_at: string
          enabled: boolean
          permissions: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          permissions?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          permissions?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_activity: {
        Row: {
          action: string
          agent_id: string
          created_at: string
          detail: NonNullable<Json>
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          agent_id: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          agent_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      agent_assignments: {
        Row: {
          agent_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_assignments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agent_accounts"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "agent_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_activations: {
        Row: {
          activated_at: string | null
          active: boolean | null
          bot_id: string
          current_earnings: number | null
          id: string
          invested: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          active?: boolean | null
          bot_id: string
          current_earnings?: number | null
          id?: string
          invested?: number
          user_id: string
        }
        Update: {
          activated_at?: string | null
          active?: boolean | null
          bot_id?: string
          current_earnings?: number | null
          id?: string
          invested?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_activations_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      bots: {
        Row: {
          active: boolean | null
          created_at: string | null
          description: string | null
          duration_days: number | null
          id: string
          min_investment: number | null
          name: string
          risk: string
          roi_percent: number | null
          user_count: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          duration_days?: number | null
          id?: string
          min_investment?: number | null
          name: string
          risk: string
          roi_percent?: number | null
          user_count?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          duration_days?: number | null
          id?: string
          min_investment?: number | null
          name?: string
          risk?: string
          roi_percent?: number | null
          user_count?: number | null
        }
        Relationships: []
      }
      copy_positions: {
        Row: {
          active: boolean | null
          current_value: number | null
          id: string
          invested: number
          pnl: number | null
          started_at: string | null
          trader_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          current_value?: number | null
          id?: string
          invested?: number
          pnl?: number | null
          started_at?: string | null
          trader_id: string
          user_id: string
        }
        Update: {
          active?: boolean | null
          current_value?: number | null
          id?: string
          invested?: number
          pnl?: number | null
          started_at?: string | null
          trader_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copy_positions_trader_id_fkey"
            columns: ["trader_id"]
            isOneToOne: false
            referencedRelation: "traders"
            referencedColumns: ["id"]
          },
        ]
      }
      crypto_wallets: {
        Row: {
          address: string
          coin: string
          created_at: string | null
          id: string
          label: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          coin: string
          created_at?: string | null
          id?: string
          label?: string | null
          user_id: string
        }
        Update: {
          address?: string
          coin?: string
          created_at?: string | null
          id?: string
          label?: string | null
          user_id?: string
        }
        Relationships: []
      }
      deposit_addresses: {
        Row: {
          active: boolean | null
          address: string
          coin: string
          created_at: string | null
          id: string
          label: string | null
          network: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          address: string
          coin: string
          created_at?: string | null
          id?: string
          label?: string | null
          network?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string
          coin?: string
          created_at?: string | null
          id?: string
          label?: string | null
          network?: string | null
        }
        Relationships: []
      }
      gold_machines: {
        Row: {
          active: boolean | null
          created_at: string | null
          daily_earnings_usd: number | null
          description: string | null
          id: string
          name: string
          price: number | null
          user_count: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          daily_earnings_usd?: number | null
          description?: string | null
          id?: string
          name: string
          price?: number | null
          user_count?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          daily_earnings_usd?: number | null
          description?: string | null
          id?: string
          name?: string
          price?: number | null
          user_count?: number | null
        }
        Relationships: []
      }
      gold_purchases: {
        Row: {
          active: boolean | null
          amount: number
          daily_earnings_usd: number | null
          id: string
          machine_id: string
          purchased_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          amount: number
          daily_earnings_usd?: number | null
          id?: string
          machine_id: string
          purchased_at?: string | null
          user_id: string
        }
        Update: {
          active?: boolean | null
          amount?: number
          daily_earnings_usd?: number | null
          id?: string
          machine_id?: string
          purchased_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gold_purchases_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "gold_machines"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_plans: {
        Row: {
          active: boolean | null
          created_at: string | null
          duration_days: number | null
          id: string
          max_amount: number | null
          min_amount: number | null
          name: string
          roi_percent: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          duration_days?: number | null
          id?: string
          max_amount?: number | null
          min_amount?: number | null
          name: string
          roi_percent?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          duration_days?: number | null
          id?: string
          max_amount?: number | null
          min_amount?: number | null
          name?: string
          roi_percent?: number | null
        }
        Relationships: []
      }
      investments: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          plan_id: string
          roi_percent: number | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          plan_id: string
          roi_percent?: number | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          plan_id?: string
          roi_percent?: number | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "investments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "investment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_submissions: {
        Row: {
          address: string | null
          doc_type: string | null
          email: string | null
          first_name: string | null
          id: string
          id_back_url: string | null
          id_front_url: string | null
          last_name: string | null
          middle_name: string | null
          phone: string | null
          review_note: string | null
          selfie_url: string | null
          status: string
          submitted_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          doc_type?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          id_back_url?: string | null
          id_front_url?: string | null
          last_name?: string | null
          middle_name?: string | null
          phone?: string | null
          review_note?: string | null
          selfie_url?: string | null
          status?: string
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          address?: string | null
          doc_type?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          id_back_url?: string | null
          id_front_url?: string | null
          last_name?: string | null
          middle_name?: string | null
          phone?: string | null
          review_note?: string | null
          selfie_url?: string | null
          status?: string
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      loans: {
        Row: {
          amount: number
          created_at: string | null
          days: number
          fee_amount: number | null
          id: string
          interest_amount: number | null
          repay_amount: number | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          days: number
          fee_amount?: number | null
          id?: string
          interest_amount?: number | null
          repay_amount?: number | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          days?: number
          fee_amount?: number | null
          id?: string
          interest_amount?: number | null
          repay_amount?: number | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      mining_contracts: {
        Row: {
          active: boolean
          id: string
          invested: number
          mined: number
          plan_id: string
          started_at: string
          units: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          invested?: number
          mined?: number
          plan_id: string
          started_at?: string
          units?: number
          user_id: string
        }
        Update: {
          active?: boolean
          id?: string
          invested?: number
          mined?: number
          plan_id?: string
          started_at?: string
          units?: number
          user_id?: string
        }
        Relationships: []
      }
      mining_plans: {
        Row: {
          active: boolean | null
          created_at: string | null
          daily_reward_usd: number | null
          duration_days: number | null
          hashrate_ths: number | null
          id: string
          name: string
          price: number | null
          user_count: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          daily_reward_usd?: number | null
          duration_days?: number | null
          hashrate_ths?: number | null
          id?: string
          name: string
          price?: number | null
          user_count?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          daily_reward_usd?: number | null
          duration_days?: number | null
          hashrate_ths?: number | null
          id?: string
          name?: string
          price?: number | null
          user_count?: number | null
        }
        Relationships: []
      }
      mining_purchases: {
        Row: {
          active: boolean | null
          amount: number
          daily_reward_usd: number | null
          id: string
          plan_id: string
          purchased_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          amount: number
          daily_reward_usd?: number | null
          id?: string
          plan_id: string
          purchased_at?: string | null
          user_id: string
        }
        Update: {
          active?: boolean | null
          amount?: number
          daily_reward_usd?: number | null
          id?: string
          plan_id?: string
          purchased_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mining_purchases_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "mining_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string | null
          id: string
          read: boolean | null
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string | null
          id?: string
          read?: boolean | null
          title: string
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          id?: string
          read?: boolean | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      payment_page_submissions: {
        Row: {
          created_at: string
          id: string
          page_token: string
          payer_email: string
          payer_name: string
          receipt_key: string
          reference: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          page_token: string
          payer_email: string
          payer_name: string
          receipt_key: string
          reference: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          page_token?: string
          payer_email?: string
          payer_name?: string
          receipt_key?: string
          reference?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_page_submissions_page_token_fkey"
            columns: ["page_token"]
            isOneToOne: false
            referencedRelation: "payment_pages"
            referencedColumns: ["token"]
          },
        ]
      }
      payment_pages: {
        Row: {
          address_id: string | null
          amount: number
          created_at: string
          created_by: string
          description: string
          documents: NonNullable<Json>
          enabled: boolean
          method_id: string
          title: string
          token: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address_id?: string | null
          amount: number
          created_at?: string
          created_by: string
          description?: string
          documents?: NonNullable<Json>
          enabled?: boolean
          method_id: string
          title: string
          token?: string
          user_id?: string | null
        }
        Update: {
          address_id?: string | null
          amount?: number
          created_at?: string
          created_by?: string
          description?: string
          documents?: NonNullable<Json>
          enabled?: boolean
          method_id?: string
          title?: string
          token?: string
          user_id?: string | null
        }
        Relationships: []
      }
      private_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          deleted_at: string | null
          email: string
          full_name: string | null
          id: string
          is_suspended: boolean | null
          is_verified: boolean | null
          phone: string | null
          referral_code: string
          referred_by: string | null
          two_fa_enabled: boolean | null
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          email: string
          full_name?: string | null
          id: string
          is_suspended?: boolean | null
          is_verified?: boolean | null
          phone?: string | null
          referral_code?: string
          referred_by?: string | null
          two_fa_enabled?: boolean | null
          wallet_address?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          is_suspended?: boolean | null
          is_verified?: boolean | null
          phone?: string | null
          referral_code?: string
          referred_by?: string | null
          two_fa_enabled?: boolean | null
          wallet_address?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          commission_earned: number | null
          created_at: string | null
          id: string
          referred_id: string
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          commission_earned?: number | null
          created_at?: string | null
          id?: string
          referred_id: string
          referrer_id: string
        }
        Update: {
          commission_earned?: number | null
          created_at?: string | null
          id?: string
          referred_id?: string
          referrer_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string
          created_at: string | null
          generated: boolean | null
          id: string
          published: boolean | null
          rating: number
          user_id: string | null
          user_name: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string | null
          generated?: boolean | null
          id?: string
          published?: boolean | null
          rating: number
          user_id?: string | null
          user_name: string
        }
        Update: {
          comment?: string
          created_at?: string | null
          generated?: boolean | null
          id?: string
          published?: boolean | null
          rating?: number
          user_id?: string | null
          user_name?: string
        }
        Relationships: []
      }
      sent_emails: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          subject: string
          to_email: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          subject?: string
          to_email: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          subject?: string
          to_email?: string
          user_id?: string | null
        }
        Relationships: []
      }
      service_connections: {
        Row: {
          active: boolean
          id: string
          invested: number
          kind: string
          progress: number
          ref_id: string
          started_at: string
          units: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          invested?: number
          kind: string
          progress?: number
          ref_id: string
          started_at?: string
          units?: number
          user_id: string
        }
        Update: {
          active?: boolean
          id?: string
          invested?: number
          kind?: string
          progress?: number
          ref_id?: string
          started_at?: string
          units?: number
          user_id?: string
        }
        Relationships: []
      }
      signal_subscriptions: {
        Row: {
          active: boolean | null
          ends_at: string | null
          id: string
          signal_id: string
          started_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          ends_at?: string | null
          id?: string
          signal_id: string
          started_at?: string | null
          user_id: string
        }
        Update: {
          active?: boolean | null
          ends_at?: string | null
          id?: string
          signal_id?: string
          started_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "signal_subscriptions_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "signals"
            referencedColumns: ["id"]
          },
        ]
      }
      signals: {
        Row: {
          active: boolean | null
          created_at: string | null
          features: string[] | null
          id: string
          monthly_price: number | null
          name: string
          success_rate: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          features?: string[] | null
          id?: string
          monthly_price?: number | null
          name: string
          success_rate?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          features?: string[] | null
          id?: string
          monthly_price?: number | null
          name?: string
          success_rate?: number | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      spin_prizes: {
        Row: {
          active: boolean | null
          created_at: string | null
          id: string
          kind: string
          label: string
          value: number | null
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          kind: string
          label: string
          value?: number | null
          weight?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          kind?: string
          label?: string
          value?: number | null
          weight?: number | null
        }
        Relationships: []
      }
      spin_wins: {
        Row: {
          claimed: boolean | null
          created_at: string | null
          id: string
          kind: string
          prize_label: string
          user_id: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          claimed?: boolean | null
          created_at?: string | null
          id?: string
          kind: string
          prize_label: string
          user_id: string
          value?: number | null
        }
        Update: {
          claimed?: boolean | null
          created_at?: string | null
          id?: string
          kind?: string
          prize_label?: string
          user_id?: string
          value?: number | null
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          ai_reply: string | null
          body: string
          channel: string
          chat_id: string
          created_at: string
          email: string
          id: string
          name: string
          reply: string | null
          status: string
          subject: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_reply?: string | null
          body?: string
          channel?: string
          chat_id: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          reply?: string | null
          status?: string
          subject?: string
          user_id?: string | null
        }
        Update: {
          ai_reply?: string | null
          body?: string
          channel?: string
          chat_id?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          reply?: string | null
          status?: string
          subject?: string
          user_id?: string | null
        }
        Relationships: []
      }
      traders: {
        Row: {
          active: boolean | null
          avatar_url: string | null
          created_at: string | null
          followers: number | null
          id: string
          months_active: number | null
          name: string
          pnl: number | null
          roi_percent: number | null
          strategy: string | null
          win_rate: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          avatar_url?: string | null
          created_at?: string | null
          followers?: number | null
          id?: string
          months_active?: number | null
          name: string
          pnl?: number | null
          roi_percent?: number | null
          strategy?: string | null
          win_rate?: number | null
        }
        Update: {
          active?: boolean | null
          avatar_url?: string | null
          created_at?: string | null
          followers?: number | null
          id?: string
          months_active?: number | null
          name?: string
          pnl?: number | null
          roi_percent?: number | null
          strategy?: string | null
          win_rate?: number | null
        }
        Relationships: []
      }
      trades: {
        Row: {
          amount: number
          asset: string
          created_at: string | null
          entry_price: number | null
          exit_price: number | null
          expiration: number | null
          id: string
          leverage: number | null
          pnl: number | null
          side: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          asset: string
          created_at?: string | null
          entry_price?: number | null
          exit_price?: number | null
          expiration?: number | null
          id?: string
          leverage?: number | null
          pnl?: number | null
          side: string
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          asset?: string
          created_at?: string | null
          entry_price?: number | null
          exit_price?: number | null
          expiration?: number | null
          id?: string
          leverage?: number | null
          pnl?: number | null
          side?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          client_key: string | null
          created_at: string | null
          id: string
          metadata: Json | null
          note: string | null
          status: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          client_key?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          note?: string | null
          status?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          client_key?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          note?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number | null
          bonus: number | null
          bonus_adjustment: number
          crypto_version: number
          profit_adjustment: number
          profit_cashed_out: number
          referral_adjustment: number
          total_deposit: number | null
          total_profit: number | null
          total_withdrawal: number | null
          updated_at: string | null
          user_id: string
          withdrawal_adjustment: number
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          bonus?: number | null
          bonus_adjustment?: number
          crypto_version?: number
          profit_adjustment?: number
          profit_cashed_out?: number
          referral_adjustment?: number
          total_deposit?: number | null
          total_profit?: number | null
          total_withdrawal?: number | null
          updated_at?: string | null
          user_id: string
          withdrawal_adjustment?: number
        }
        Update: {
          balance?: number | null
          bonus?: number | null
          bonus_adjustment?: number
          crypto_version?: number
          profit_adjustment?: number
          profit_cashed_out?: number
          referral_adjustment?: number
          total_deposit?: number | null
          total_profit?: number | null
          total_withdrawal?: number | null
          updated_at?: string | null
          user_id?: string
          withdrawal_adjustment?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_balance_base: { Args: { _user: string }; Returns: Json }
      admin_approve_claim_fund: { Args: { _email: string }; Returns: Json }
      admin_balance_summary: { Args: { _user: string }; Returns: Json }
      admin_save_claim_fund: {
        Args: { _delete?: boolean; _email: string; _entry: Json }
        Returns: undefined
      }
      admin_set_account_balance: {
        Args: {
          _amount: number
          _coin?: string
          _target: string
          _user: string
        }
        Returns: undefined
      }
      agent_can: {
        Args: { _agent: string; _permission: string; _user: string }
        Returns: boolean
      }
      agent_credit: {
        Args: {
          _amount: number
          _note: string
          _profit: boolean
          _request: string
          _user: string
        }
        Returns: Json
      }
      apply_configured_claim: { Args: { _email: string }; Returns: Json }
      claim_my_fund: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      save_crypto_balance_snapshot: {
        Args: { _balances: Json; _expected: number; _txs?: Json; _user: string }
        Returns: number
      }
      settle_pending_transaction: {
        Args: { _approve: boolean; _id: string }
        Returns: Json
      }
      submit_member_funding: { Args: { _items: Json }; Returns: Json }
      transfer_account_funds: {
        Args: { _amount: number; _email: string; _request: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
