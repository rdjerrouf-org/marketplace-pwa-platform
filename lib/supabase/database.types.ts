export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
      cart_items: {
        Row: {
          added_at: string | null
          id: string
          product_id: string
          quantity: number
          tenant_id: string
          updated_at: string | null
          user_id: string
          variant_id: string | null
        }
        Insert: {
          added_at?: string | null
          id?: string
          product_id: string
          quantity: number
          tenant_id: string
          updated_at?: string | null
          user_id: string
          variant_id?: string | null
        }
        Update: {
          added_at?: string | null
          id?: string
          product_id?: string
          quantity?: number
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "active_products_with_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          name_ar: string | null
          name_fr: string | null
          slug: string
          sort_order: number | null
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          name_ar?: string | null
          name_fr?: string | null
          slug: string
          sort_order?: number | null
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          name_ar?: string | null
          name_fr?: string | null
          slug?: string
          sort_order?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          commune_codes: string[] | null
          created_at: string | null
          delivery_days: Json | null
          delivery_fee: number
          delivery_time_slots: Json | null
          description: string | null
          description_ar: string | null
          description_fr: string | null
          estimated_delivery_days: number | null
          free_delivery_threshold: number | null
          id: string
          is_active: boolean | null
          max_order_amount: number | null
          min_order_amount: number | null
          postal_codes: string[] | null
          priority: number | null
          tenant_id: string
          updated_at: string | null
          wilaya_codes: string[] | null
          zone_name: string
          zone_name_ar: string | null
          zone_name_fr: string | null
        }
        Insert: {
          commune_codes?: string[] | null
          created_at?: string | null
          delivery_days?: Json | null
          delivery_fee?: number
          delivery_time_slots?: Json | null
          description?: string | null
          description_ar?: string | null
          description_fr?: string | null
          estimated_delivery_days?: number | null
          free_delivery_threshold?: number | null
          id?: string
          is_active?: boolean | null
          max_order_amount?: number | null
          min_order_amount?: number | null
          postal_codes?: string[] | null
          priority?: number | null
          tenant_id: string
          updated_at?: string | null
          wilaya_codes?: string[] | null
          zone_name: string
          zone_name_ar?: string | null
          zone_name_fr?: string | null
        }
        Update: {
          commune_codes?: string[] | null
          created_at?: string | null
          delivery_days?: Json | null
          delivery_fee?: number
          delivery_time_slots?: Json | null
          description?: string | null
          description_ar?: string | null
          description_fr?: string | null
          estimated_delivery_days?: number | null
          free_delivery_threshold?: number | null
          id?: string
          is_active?: boolean | null
          max_order_amount?: number | null
          min_order_amount?: number | null
          postal_codes?: string[] | null
          priority?: number | null
          tenant_id?: string
          updated_at?: string | null
          wilaya_codes?: string[] | null
          zone_name?: string
          zone_name_ar?: string | null
          zone_name_fr?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_transactions: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          notes: string | null
          order_id: string | null
          product_id: string
          quantity_after: number
          quantity_before: number
          quantity_change: number
          reason: string | null
          reason_ar: string | null
          reason_fr: string | null
          tenant_id: string
          total_cost: number | null
          transaction_type: string
          unit_cost: number | null
          user_id: string | null
          variant_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          notes?: string | null
          order_id?: string | null
          product_id: string
          quantity_after: number
          quantity_before: number
          quantity_change: number
          reason?: string | null
          reason_ar?: string | null
          reason_fr?: string | null
          tenant_id: string
          total_cost?: number | null
          transaction_type: string
          unit_cost?: number | null
          user_id?: string | null
          variant_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          notes?: string | null
          order_id?: string | null
          product_id?: string
          quantity_after?: number
          quantity_before?: number
          quantity_change?: number
          reason?: string | null
          reason_ar?: string | null
          reason_fr?: string | null
          tenant_id?: string
          total_cost?: number | null
          transaction_type?: string
          unit_cost?: number | null
          user_id?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "active_products_with_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_logs: {
        Row: {
          channel: string
          created_at: string | null
          error_message: string | null
          id: string
          message: string
          notification_type: string
          recipient: string
          sent_at: string | null
          status: string | null
          subject: string | null
          tenant_id: string
        }
        Insert: {
          channel: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          message: string
          notification_type: string
          recipient: string
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          tenant_id: string
        }
        Update: {
          channel?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          message?: string
          notification_type?: string
          recipient?: string
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string | null
          daily_summary_time: string | null
          email_address: string | null
          email_enabled: boolean | null
          id: string
          low_stock_threshold: number | null
          notification_language: string | null
          notify_customer_review: boolean | null
          notify_daily_sales_summary: boolean | null
          notify_low_stock: boolean | null
          notify_monthly_sales_summary: boolean | null
          notify_new_customer: boolean | null
          notify_new_order: boolean | null
          notify_order_cancellation: boolean | null
          notify_order_status_change: boolean | null
          notify_out_of_stock: boolean | null
          notify_payment_received: boolean | null
          notify_weekly_sales_summary: boolean | null
          sms_enabled: boolean | null
          sms_notify_new_order: boolean | null
          sms_notify_urgent_orders: boolean | null
          sms_phone: string | null
          sms_provider: string | null
          tenant_id: string
          timezone: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          daily_summary_time?: string | null
          email_address?: string | null
          email_enabled?: boolean | null
          id?: string
          low_stock_threshold?: number | null
          notification_language?: string | null
          notify_customer_review?: boolean | null
          notify_daily_sales_summary?: boolean | null
          notify_low_stock?: boolean | null
          notify_monthly_sales_summary?: boolean | null
          notify_new_customer?: boolean | null
          notify_new_order?: boolean | null
          notify_order_cancellation?: boolean | null
          notify_order_status_change?: boolean | null
          notify_out_of_stock?: boolean | null
          notify_payment_received?: boolean | null
          notify_weekly_sales_summary?: boolean | null
          sms_enabled?: boolean | null
          sms_notify_new_order?: boolean | null
          sms_notify_urgent_orders?: boolean | null
          sms_phone?: string | null
          sms_provider?: string | null
          tenant_id: string
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          daily_summary_time?: string | null
          email_address?: string | null
          email_enabled?: boolean | null
          id?: string
          low_stock_threshold?: number | null
          notification_language?: string | null
          notify_customer_review?: boolean | null
          notify_daily_sales_summary?: boolean | null
          notify_low_stock?: boolean | null
          notify_monthly_sales_summary?: boolean | null
          notify_new_customer?: boolean | null
          notify_new_order?: boolean | null
          notify_order_cancellation?: boolean | null
          notify_order_status_change?: boolean | null
          notify_out_of_stock?: boolean | null
          notify_payment_received?: boolean | null
          notify_weekly_sales_summary?: boolean | null
          sms_enabled?: boolean | null
          sms_notify_new_order?: boolean | null
          sms_notify_urgent_orders?: boolean | null
          sms_phone?: string | null
          sms_provider?: string | null
          tenant_id?: string
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string | null
          id: string
          order_id: string | null
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variant_id: string | null
          variant_name: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "active_products_with_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_notes: {
        Row: {
          created_at: string | null
          id: string
          is_customer_visible: boolean | null
          note: string
          order_id: string
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_customer_visible?: boolean | null
          note: string
          order_id: string
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_customer_visible?: boolean | null
          note?: string
          order_id?: string
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_notes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_refunds: {
        Row: {
          created_at: string | null
          id: string
          notes: string | null
          order_id: string
          processed_at: string | null
          processed_by: string | null
          refund_amount: number
          refund_reason: string
          refund_type: string
          refunded_items: Json | null
          status: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          notes?: string | null
          order_id: string
          processed_at?: string | null
          processed_by?: string | null
          refund_amount: number
          refund_reason: string
          refund_type: string
          refunded_items?: Json | null
          status?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          processed_at?: string | null
          processed_by?: string | null
          refund_amount?: number
          refund_reason?: string
          refund_type?: string
          refunded_items?: Json | null
          status?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_refunds_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          commune: string | null
          created_at: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_fee: number | null
          delivery_zone_id: string | null
          id: string
          notes: string | null
          order_number: string
          payment_method: string | null
          payment_status: string | null
          payment_transaction_id: string | null
          status: string | null
          subtotal: number
          tenant_id: string | null
          total: number
          updated_at: string | null
          user_id: string | null
          wilaya: string | null
        }
        Insert: {
          commune?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_fee?: number | null
          delivery_zone_id?: string | null
          id?: string
          notes?: string | null
          order_number: string
          payment_method?: string | null
          payment_status?: string | null
          payment_transaction_id?: string | null
          status?: string | null
          subtotal: number
          tenant_id?: string | null
          total: number
          updated_at?: string | null
          user_id?: string | null
          wilaya?: string | null
        }
        Update: {
          commune?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_fee?: number | null
          delivery_zone_id?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          payment_method?: string | null
          payment_status?: string | null
          payment_transaction_id?: string | null
          status?: string | null
          subtotal?: number
          tenant_id?: string | null
          total?: number
          updated_at?: string | null
          user_id?: string | null
          wilaya?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivery_zone_id_fkey"
            columns: ["delivery_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_payment_transaction_id_fkey"
            columns: ["payment_transaction_id"]
            isOneToOne: false
            referencedRelation: "payment_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount: number
          chargily_metadata: Json | null
          checkout_id: string
          checkout_url: string | null
          created_at: string | null
          currency: string | null
          customer_email: string | null
          customer_phone: string | null
          description: string | null
          expires_at: string | null
          id: string
          invoice_number: string | null
          order_id: string | null
          paid_at: string | null
          payment_method: string | null
          status: string
          tenant_id: string | null
          updated_at: string | null
          webhook_payload: Json | null
          webhook_received: boolean | null
          webhook_received_at: string | null
          webhook_signature: string | null
        }
        Insert: {
          amount: number
          chargily_metadata?: Json | null
          checkout_id: string
          checkout_url?: string | null
          created_at?: string | null
          currency?: string | null
          customer_email?: string | null
          customer_phone?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          invoice_number?: string | null
          order_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string | null
          webhook_payload?: Json | null
          webhook_received?: boolean | null
          webhook_received_at?: string | null
          webhook_signature?: string | null
        }
        Update: {
          amount?: number
          chargily_metadata?: Json | null
          checkout_id?: string
          checkout_url?: string | null
          created_at?: string | null
          currency?: string | null
          customer_email?: string | null
          customer_phone?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          invoice_number?: string | null
          order_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          tenant_id?: string | null
          updated_at?: string | null
          webhook_payload?: Json | null
          webhook_received?: boolean | null
          webhook_received_at?: string | null
          webhook_signature?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_invoices: {
        Row: {
          created_at: string | null
          currency: string | null
          discount_amount: number | null
          due_date: string
          id: string
          internal_notes: string | null
          invoice_number: string
          issue_date: string
          items: Json
          notes: string | null
          paid_amount: number | null
          paid_at: string | null
          payment_method: string | null
          payment_reference: string | null
          status: string
          subscription_id: string | null
          subtotal: number
          tax_amount: number | null
          tenant_id: string
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          discount_amount?: number | null
          due_date: string
          id?: string
          internal_notes?: string | null
          invoice_number: string
          issue_date?: string
          items?: Json
          notes?: string | null
          paid_amount?: number | null
          paid_at?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          status?: string
          subscription_id?: string | null
          subtotal: number
          tax_amount?: number | null
          tenant_id: string
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          discount_amount?: number | null
          due_date?: string
          id?: string
          internal_notes?: string | null
          invoice_number?: string
          issue_date?: string
          items?: Json
          notes?: string | null
          paid_amount?: number | null
          paid_at?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          status?: string
          subscription_id?: string | null
          subtotal?: number
          tax_amount?: number | null
          tenant_id?: string
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "store_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_transactions: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          description: string | null
          id: string
          invoice_id: string | null
          metadata: Json | null
          payment_date: string | null
          payment_method: string | null
          payment_reference: string | null
          status: string
          subscription_id: string | null
          tenant_id: string
          transaction_type: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          invoice_id?: string | null
          metadata?: Json | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          status?: string
          subscription_id?: string | null
          tenant_id: string
          transaction_type: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          invoice_id?: string | null
          metadata?: Json | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          status?: string
          subscription_id?: string | null
          tenant_id?: string
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "platform_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "store_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_transactions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string | null
          display_order: number | null
          id: string
          image_url: string
          is_primary: boolean | null
          product_id: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          alt_text?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url: string
          is_primary?: boolean | null
          product_id: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url?: string
          is_primary?: boolean | null
          product_id?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "active_products_with_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          comment: string | null
          comment_ar: string | null
          comment_fr: string | null
          created_at: string | null
          helpful_count: number | null
          id: string
          is_approved: boolean | null
          is_featured: boolean | null
          is_verified_purchase: boolean | null
          order_id: string | null
          product_id: string
          rating: number
          tenant_id: string
          title: string | null
          title_ar: string | null
          title_fr: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          comment?: string | null
          comment_ar?: string | null
          comment_fr?: string | null
          created_at?: string | null
          helpful_count?: number | null
          id?: string
          is_approved?: boolean | null
          is_featured?: boolean | null
          is_verified_purchase?: boolean | null
          order_id?: string | null
          product_id: string
          rating: number
          tenant_id: string
          title?: string | null
          title_ar?: string | null
          title_fr?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          comment?: string | null
          comment_ar?: string | null
          comment_fr?: string | null
          created_at?: string | null
          helpful_count?: number | null
          id?: string
          is_approved?: boolean | null
          is_featured?: boolean | null
          is_verified_purchase?: boolean | null
          order_id?: string | null
          product_id?: string
          rating?: number
          tenant_id?: string
          title?: string | null
          title_ar?: string | null
          title_fr?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "active_products_with_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          barcode: string | null
          cost_price: number | null
          created_at: string | null
          id: string
          image_url: string | null
          images: Json | null
          is_active: boolean | null
          is_default: boolean | null
          options: Json | null
          price: number
          product_id: string
          sale_price: number | null
          sku: string | null
          stock_quantity: number | null
          tenant_id: string
          updated_at: string | null
          variant_name: string | null
          variant_name_ar: string | null
          variant_name_fr: string | null
          volume: number | null
          weight: number | null
        }
        Insert: {
          barcode?: string | null
          cost_price?: number | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          images?: Json | null
          is_active?: boolean | null
          is_default?: boolean | null
          options?: Json | null
          price: number
          product_id: string
          sale_price?: number | null
          sku?: string | null
          stock_quantity?: number | null
          tenant_id: string
          updated_at?: string | null
          variant_name?: string | null
          variant_name_ar?: string | null
          variant_name_fr?: string | null
          volume?: number | null
          weight?: number | null
        }
        Update: {
          barcode?: string | null
          cost_price?: number | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          images?: Json | null
          is_active?: boolean | null
          is_default?: boolean | null
          options?: Json | null
          price?: number
          product_id?: string
          sale_price?: number | null
          sku?: string | null
          stock_quantity?: number | null
          tenant_id?: string
          updated_at?: string | null
          variant_name?: string | null
          variant_name_ar?: string | null
          variant_name_fr?: string | null
          volume?: number | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "active_products_with_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          allergens: Json | null
          allow_backorder: boolean | null
          barcode: string | null
          category_id: string | null
          cost_price: number | null
          created_at: string | null
          description: string | null
          description_ar: string | null
          description_fr: string | null
          expiry_date: string | null
          id: string
          image_url: string | null
          images: Json | null
          is_active: boolean | null
          is_digital: boolean | null
          is_featured: boolean | null
          low_stock_threshold: number | null
          max_stock_level: number | null
          meta_description: string | null
          meta_title: string | null
          min_stock_level: number | null
          name: string
          name_ar: string | null
          name_fr: string | null
          nutritional_info: Json | null
          origin_country: string | null
          price: number
          requires_shipping: boolean | null
          sale_price: number | null
          search_vector_ar: unknown
          search_vector_fr: unknown
          sku: string | null
          sort_order: number | null
          stock_quantity: number | null
          tags: Json | null
          tenant_id: string | null
          track_inventory: boolean | null
          unit: string | null
          updated_at: string | null
          weight: number | null
        }
        Insert: {
          allergens?: Json | null
          allow_backorder?: boolean | null
          barcode?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_fr?: string | null
          expiry_date?: string | null
          id?: string
          image_url?: string | null
          images?: Json | null
          is_active?: boolean | null
          is_digital?: boolean | null
          is_featured?: boolean | null
          low_stock_threshold?: number | null
          max_stock_level?: number | null
          meta_description?: string | null
          meta_title?: string | null
          min_stock_level?: number | null
          name: string
          name_ar?: string | null
          name_fr?: string | null
          nutritional_info?: Json | null
          origin_country?: string | null
          price: number
          requires_shipping?: boolean | null
          sale_price?: number | null
          search_vector_ar?: unknown
          search_vector_fr?: unknown
          sku?: string | null
          sort_order?: number | null
          stock_quantity?: number | null
          tags?: Json | null
          tenant_id?: string | null
          track_inventory?: boolean | null
          unit?: string | null
          updated_at?: string | null
          weight?: number | null
        }
        Update: {
          allergens?: Json | null
          allow_backorder?: boolean | null
          barcode?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_fr?: string | null
          expiry_date?: string | null
          id?: string
          image_url?: string | null
          images?: Json | null
          is_active?: boolean | null
          is_digital?: boolean | null
          is_featured?: boolean | null
          low_stock_threshold?: number | null
          max_stock_level?: number | null
          meta_description?: string | null
          meta_title?: string | null
          min_stock_level?: number | null
          name?: string
          name_ar?: string | null
          name_fr?: string | null
          nutritional_info?: Json | null
          origin_country?: string | null
          price?: number
          requires_shipping?: boolean | null
          sale_price?: number | null
          search_vector_ar?: unknown
          search_vector_fr?: unknown
          sku?: string | null
          sort_order?: number | null
          stock_quantity?: number | null
          tags?: Json | null
          tenant_id?: string | null
          track_inventory?: boolean | null
          unit?: string | null
          updated_at?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          commune: string | null
          created_at: string | null
          id: string
          is_admin: boolean | null
          is_global_admin: boolean | null
          name: string
          phone: string | null
          preferences: Json | null
          tenant_id: string | null
          updated_at: string | null
          wilaya: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          commune?: string | null
          created_at?: string | null
          id: string
          is_admin?: boolean | null
          is_global_admin?: boolean | null
          name: string
          phone?: string | null
          preferences?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
          wilaya?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          commune?: string | null
          created_at?: string | null
          id?: string
          is_admin?: boolean | null
          is_global_admin?: boolean | null
          name?: string
          phone?: string | null
          preferences?: Json | null
          tenant_id?: string | null
          updated_at?: string | null
          wilaya?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_usages: {
        Row: {
          discount_amount: number
          final_amount: number
          id: string
          order_id: string
          original_amount: number
          promotion_id: string
          tenant_id: string
          used_at: string | null
          user_id: string
        }
        Insert: {
          discount_amount: number
          final_amount: number
          id?: string
          order_id: string
          original_amount: number
          promotion_id: string
          tenant_id: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          discount_amount?: number
          final_amount?: number
          id?: string
          order_id?: string
          original_amount?: number
          promotion_id?: string
          tenant_id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_usages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_usages_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_usages_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          applicable_categories: Json | null
          applicable_products: Json | null
          buy_quantity: number | null
          code: string
          created_at: string | null
          created_by: string | null
          current_uses: number | null
          description: string | null
          discount_value: number
          ends_at: string | null
          excluded_products: Json | null
          get_discount_percentage: number | null
          get_quantity: number | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          max_uses: number | null
          max_uses_per_customer: number | null
          min_purchase_amount: number | null
          min_quantity: number | null
          name: string
          starts_at: string
          tenant_id: string
          type: string
          updated_at: string | null
        }
        Insert: {
          applicable_categories?: Json | null
          applicable_products?: Json | null
          buy_quantity?: number | null
          code: string
          created_at?: string | null
          created_by?: string | null
          current_uses?: number | null
          description?: string | null
          discount_value: number
          ends_at?: string | null
          excluded_products?: Json | null
          get_discount_percentage?: number | null
          get_quantity?: number | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          max_uses?: number | null
          max_uses_per_customer?: number | null
          min_purchase_amount?: number | null
          min_quantity?: number | null
          name: string
          starts_at: string
          tenant_id: string
          type: string
          updated_at?: string | null
        }
        Update: {
          applicable_categories?: Json | null
          applicable_products?: Json | null
          buy_quantity?: number | null
          code?: string
          created_at?: string | null
          created_by?: string | null
          current_uses?: number | null
          description?: string | null
          discount_value?: number
          ends_at?: string | null
          excluded_products?: Json | null
          get_discount_percentage?: number | null
          get_quantity?: number | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          max_uses?: number | null
          max_uses_per_customer?: number | null
          min_purchase_amount?: number | null
          min_quantity?: number | null
          name?: string
          starts_at?: string
          tenant_id?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_admins: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          permissions: Json | null
          role: string | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          permissions?: Json | null
          role?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          permissions?: Json | null
          role?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_admins_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_subscriptions: {
        Row: {
          amount: number
          auto_renew: boolean | null
          billing_cycle: string
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string | null
          currency: string | null
          end_date: string
          id: string
          last_payment_amount: number | null
          last_payment_date: string | null
          next_billing_date: string
          notes: string | null
          plan_id: string
          start_date: string
          status: string
          tenant_id: string
          trial_end_date: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          auto_renew?: boolean | null
          billing_cycle: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string | null
          currency?: string | null
          end_date: string
          id?: string
          last_payment_amount?: number | null
          last_payment_date?: string | null
          next_billing_date: string
          notes?: string | null
          plan_id: string
          start_date: string
          status?: string
          tenant_id: string
          trial_end_date?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          auto_renew?: boolean | null
          billing_cycle?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string | null
          currency?: string | null
          end_date?: string
          id?: string
          last_payment_amount?: number | null
          last_payment_date?: string | null
          next_billing_date?: string
          notes?: string | null
          plan_id?: string
          start_date?: string
          status?: string
          tenant_id?: string
          trial_end_date?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string | null
          description: string | null
          description_ar: string | null
          description_fr: string | null
          display_order: number | null
          features: Json | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          max_orders_per_month: number | null
          max_products: number | null
          max_storage_mb: number | null
          monthly_price: number
          name: string
          name_ar: string | null
          name_fr: string | null
          updated_at: string | null
          yearly_price: number | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_fr?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          max_orders_per_month?: number | null
          max_products?: number | null
          max_storage_mb?: number | null
          monthly_price: number
          name: string
          name_ar?: string | null
          name_fr?: string | null
          updated_at?: string | null
          yearly_price?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_fr?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          max_orders_per_month?: number | null
          max_products?: number | null
          max_storage_mb?: number | null
          monthly_price?: number
          name?: string
          name_ar?: string | null
          name_fr?: string | null
          updated_at?: string | null
          yearly_price?: number | null
        }
        Relationships: []
      }
      tenants: {
        Row: {
          address: string | null
          chargily_account_email: string | null
          chargily_api_secret_key_encrypted: string | null
          chargily_configured_at: string | null
          chargily_enabled: boolean | null
          chargily_last_test_at: string | null
          chargily_mode: string | null
          chargily_verified_at: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          currency: string | null
          delivery_fee: number | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          minimum_order: number | null
          name: string
          name_ar: string | null
          name_fr: string | null
          online_payments_enabled: boolean | null
          primary_color: string | null
          slug: string
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          chargily_account_email?: string | null
          chargily_api_secret_key_encrypted?: string | null
          chargily_configured_at?: string | null
          chargily_enabled?: boolean | null
          chargily_last_test_at?: string | null
          chargily_mode?: string | null
          chargily_verified_at?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          currency?: string | null
          delivery_fee?: number | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          minimum_order?: number | null
          name: string
          name_ar?: string | null
          name_fr?: string | null
          online_payments_enabled?: boolean | null
          primary_color?: string | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          chargily_account_email?: string | null
          chargily_api_secret_key_encrypted?: string | null
          chargily_configured_at?: string | null
          chargily_enabled?: boolean | null
          chargily_last_test_at?: string | null
          chargily_mode?: string | null
          chargily_verified_at?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          currency?: string | null
          delivery_fee?: number | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          minimum_order?: number | null
          name?: string
          name_ar?: string | null
          name_fr?: string | null
          online_payments_enabled?: boolean | null
          primary_color?: string | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      active_products_with_category: {
        Row: {
          allergens: Json | null
          allow_backorder: boolean | null
          barcode: string | null
          category_id: string | null
          category_name: string | null
          category_name_ar: string | null
          category_name_fr: string | null
          cost_price: number | null
          created_at: string | null
          description: string | null
          description_ar: string | null
          description_fr: string | null
          expiry_date: string | null
          id: string | null
          image_url: string | null
          images: Json | null
          is_active: boolean | null
          is_digital: boolean | null
          is_featured: boolean | null
          low_stock_threshold: number | null
          max_stock_level: number | null
          meta_description: string | null
          meta_title: string | null
          min_stock_level: number | null
          name: string | null
          name_ar: string | null
          name_fr: string | null
          nutritional_info: Json | null
          origin_country: string | null
          price: number | null
          requires_shipping: boolean | null
          sale_price: number | null
          search_vector_ar: unknown
          search_vector_fr: unknown
          sku: string | null
          sort_order: number | null
          stock_quantity: number | null
          tags: Json | null
          tenant_id: string | null
          track_inventory: boolean | null
          unit: string | null
          updated_at: string | null
          weight: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_revenue_summary: {
        Row: {
          active_stores: number | null
          month: string | null
          one_time_revenue: number | null
          refund_amount: number | null
          subscription_revenue: number | null
          total_revenue: number | null
          transaction_count: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_products_by_tenant_slug: {
        Args: { tenant_slug: string }
        Returns: {
          category_id: string
          description: string
          description_ar: string
          description_fr: string
          id: string
          image_url: string
          is_featured: boolean
          name: string
          name_ar: string
          name_fr: string
          price: number
          sale_price: number
          stock_quantity: number
          unit: string
          weight: number
        }[]
      }
      get_store_admin_emails: {
        Args: { tenant_uuid: string }
        Returns: {
          email: string
          role: string
          user_id: string
        }[]
      }
      get_store_admin_permissions: {
        Args: { tenant_uuid: string; user_uuid: string }
        Returns: Json
      }
      is_store_admin: {
        Args: { tenant_uuid: string; user_uuid: string }
        Returns: boolean
      }
      refresh_revenue_summary: { Args: never; Returns: undefined }
      search_products_ar: {
        Args: { p_tenant_id?: string; search_query: string }
        Returns: {
          description_ar: string
          id: string
          image_url: string
          name_ar: string
          price: number
          rank: number
        }[]
      }
      search_products_fr: {
        Args: { p_tenant_id?: string; search_query: string }
        Returns: {
          description_fr: string
          id: string
          image_url: string
          name_fr: string
          price: number
          rank: number
        }[]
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
    Enums: {},
  },
} as const

