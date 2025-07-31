import { loadStripe } from '@stripe/stripe-js';

// Load Stripe with your publishable key
const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...';

// Create Stripe instance
export const stripePromise = loadStripe(stripePublishableKey);

// Stripe configuration
export const stripeConfig = {
  appearance: {
    theme: 'stripe' as const,
    variables: {
      colorPrimary: '#3b82f6',
      colorBackground: '#ffffff',
      colorText: '#374151',
      colorDanger: '#ef4444',
      fontFamily: 'Inter, system-ui, sans-serif',
      spacingUnit: '4px',
      borderRadius: '8px'
    }
  },
  loader: 'auto' as const,
};

// Subscription plan configuration
export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  interval: 'month' | 'year';
  currency: string;
  features: string[];
  popular?: boolean;
  savings?: string;
}

export const subscriptionPlans: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    interval: 'month',
    currency: 'USD',
    features: [
      'Generate up to 5 pieces of content per month',
      'Create up to 3 folders',
      'Basic content types (Blog, Article, Notes)',
      'Standard processing speed',
      'Community support'
    ]
  },
  {
    id: 'essential',
    name: 'Essential',
    price: 9,
    interval: 'month',
    currency: 'USD',
    features: [
      'Generate up to 50 pieces of content per month',
      'Create up to 20 folders',
      'Basic content types (Blog, Article, Notes)',
      'Standard processing speed',
      'Email support'
    ]
  },
  {
    id: 'advanced',
    name: 'Advanced',
    price: 19,
    interval: 'month',
    currency: 'USD',
    popular: true,
    features: [
      'Generate up to 200 pieces of content per month',
      'Create up to 100 folders',
      'All content types including Translation',
      'Priority processing speed',
      'Share up to 50 links per month',
      'Export to PDF and DOCX',
      'Priority email support'
    ]
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 29,
    interval: 'month',
    currency: 'USD',
    features: [
      'Unlimited content generation',
      'Unlimited folders',
      'All content types and formats',
      'Fastest processing speed',
      'Unlimited share links',
      'Advanced export options',
      'Custom branding options',
      '24/7 priority support',
      'API access'
    ]
  }
];

// Helper functions
export const formatPrice = (price: number, currency: string = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(price);
};

export const getPlanById = (planId: string): SubscriptionPlan | undefined => {
  return subscriptionPlans.find(plan => plan.id === planId);
};

// Stripe payment methods
export const paymentMethods = {
  card: {
    name: 'Credit Card',
    description: 'Pay with Visa, Mastercard, American Express, or other major credit cards',
    icon: '💳'
  }
};