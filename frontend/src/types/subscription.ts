export interface SubscriptionPlan {
  id: string;
  name: string;
  display_name: string;
  tier: 'free' | 'essential' | 'advanced' | 'premium';
  price_monthly: number;
  price_yearly?: number;
  description: string;
  features: string[];
  limits: {
    content_generation_limit: number;
    folder_limit: number;
    share_links_limit: number;
    export_limit: number;
    content_types: string[];
  };
  is_popular: boolean;
}

export interface SubscriptionStatus {
  current_tier: string;
  current_plan: SubscriptionPlan;
  is_active: boolean;
  starts_at?: string;
  ends_at?: string;
  auto_renew: boolean;
  payment_method?: string;
  next_billing_date?: string;
}

export interface UsageLimits {
  content_generation_limit: number;
  content_generation_used: number;
  folder_limit: number;
  folder_used: number;
  share_links_limit: number;
  share_links_used: number;
  export_limit: number;
  export_used: number;
  reset_date: string;
}

export interface CheckoutSession {
  checkout_session_id: string;
  checkout_url: string;
  plan: SubscriptionPlan;
  billing_cycle: 'monthly' | 'yearly';
  amount: number;
  currency: string;
}

export interface BillingHistoryItem {
  id: string;
  amount: number;
  status: string;
  invoice_url?: string;
  billing_period_start: string;
  billing_period_end: string;
  created_at: string;
}