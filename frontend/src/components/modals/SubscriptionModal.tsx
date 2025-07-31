import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { X, Check, Crown, Zap, Star, Sparkles, Shield, Headphones, Award, Clock, Verified } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../lib/api';
import { subscriptionPlans, formatPrice } from '../../lib/stripe';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
}


interface UsageLimits {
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

const planConfig = {
  free: {
    color: 'gray',
    icon: Crown,
    badge: 'Starter',
  },
  essential: {
    color: 'blue',
    icon: Zap,
    badge: 'Most Popular',
  },
  advanced: {
    color: 'purple',
    icon: Star,
    badge: 'Best Value',
  },
  premium: {
    color: 'orange',
    icon: Sparkles,
    badge: 'Enterprise',
  }
};

export function SubscriptionModal({ isOpen, onClose }: SubscriptionModalProps) {
  const { user } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Fetch current usage
  const { data: usage } = useQuery<UsageLimits>({
    queryKey: ['subscription-usage'],
    queryFn: () => apiClient.getUsageLimits(),
    enabled: isOpen && !!user,
  });

  const upgradeMutation = useMutation({
    mutationFn: async ({ planId }: { planId: string }) => {
      const currentUrl = window.location.origin;
      const checkoutData = await apiClient.createStripeCheckoutSession({
        subscription_tier: planId,
        success_url: `${currentUrl}/dashboard?checkout=success`,
        cancel_url: `${currentUrl}/dashboard?checkout=cancelled`
      });
      return checkoutData;
    },
    onSuccess: (data) => {
      toast.success('Redirecting to Stripe checkout...');
      // Redirect to Stripe checkout
      window.location.href = data.checkout_url;
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to start checkout process');
    },
  });

  if (!isOpen) return null;

  const handleUpgrade = (planId: string) => {
    if (planId === 'free') return;
    upgradeMutation.mutate({ planId });
  };


  const getColorClasses = (color: string) => {
    const colors = {
      gray: {
        bg: 'bg-gray-50',
        border: 'border-gray-200',
        icon: 'bg-gray-100 text-gray-600',
        button: 'bg-gray-800 hover:bg-gray-900 text-white',
        badge: 'bg-gray-100 text-gray-700',
        accent: 'text-gray-600'
      },
      blue: {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        icon: 'bg-blue-100 text-blue-600',
        button: 'bg-blue-600 hover:bg-blue-700 text-white',
        badge: 'bg-blue-100 text-blue-700',
        accent: 'text-blue-600'
      },
      purple: {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        icon: 'bg-purple-100 text-purple-600',
        button: 'bg-purple-600 hover:bg-purple-700 text-white',
        badge: 'bg-purple-100 text-purple-700',
        accent: 'text-purple-600'
      },
      orange: {
        bg: 'bg-orange-50',
        border: 'border-orange-200',
        icon: 'bg-orange-100 text-orange-600',
        button: 'bg-orange-600 hover:bg-orange-700 text-white',
        badge: 'bg-orange-100 text-orange-700',
        accent: 'text-orange-600'
      }
    };
    return colors[color as keyof typeof colors] || colors.gray;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 relative flex-shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
          
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-2">Choose Your Plan</h2>
            <p className="text-blue-100 text-lg">Select the perfect plan for your content creation needs</p>
          </div>

          {/* Usage Summary */}
          {usage && (
            <div className="mt-6 bg-white bg-opacity-10 rounded-lg p-4">
              <h3 className="font-semibold mb-3">Current Usage This Month</h3>
              <div className="grid grid-cols-4 gap-4 text-sm">
                <div className="text-center">
                  <div className="font-bold text-lg">{usage.content_generation_used}</div>
                  <div className="text-blue-200">Content Generated</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-lg">{usage.folder_used}</div>
                  <div className="text-blue-200">Folders</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-lg">{usage.share_links_used}</div>
                  <div className="text-blue-200">Share Links</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-lg">{usage.export_used}</div>
                  <div className="text-blue-200">Exports</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto flex-1 min-h-0">          
          
          {/* Billing Toggle */}
          <div className="flex justify-center mb-8">
            <div className="bg-gray-100 p-1 rounded-lg flex relative overflow-visible">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-gray-900 shadow'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-6 py-2 rounded-md font-medium transition-colors relative overflow-visible ${
                  billingCycle === 'yearly'
                    ? 'bg-white text-gray-900 shadow'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Yearly
                <span className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap z-10">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          {/* Plans Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
            {subscriptionPlans.map((plan) => {
              const config = planConfig[plan.id as keyof typeof planConfig];
              const colors = getColorClasses(config.color);
              const IconComponent = config.icon;
              const isCurrentPlan = user?.subscription_tier?.toLowerCase() === plan.id;
              const price = formatPrice(plan.price, plan.currency);

              return (
                <div
                  key={plan.id}
                  className={`relative bg-white border-2 rounded-xl p-6 flex flex-col h-[600px] transition-all duration-200 hover:shadow-lg overflow-visible ${
                    plan.popular 
                      ? 'border-blue-500 shadow-lg ring-2 ring-blue-500 ring-opacity-20' 
                      : colors.border
                  }`}
                >
                  {/* Badges Container */}
                  <div className="absolute -top-3 left-0 right-0 flex justify-between items-start px-4 pointer-events-none">
                    {/* Most Popular Badge */}
                    {plan.popular && (
                      <div className="flex-1 flex justify-center">
                        <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium whitespace-nowrap">
                          Most Popular
                        </span>
                      </div>
                    )}
                    
                    {/* Current Plan Badge */}
                    {isCurrentPlan && (
                      <div className={plan.popular ? "" : "flex-1 flex justify-center"}>
                        <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap">
                          Current
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Plan Header - Fixed Height */}
                  <div className="text-center mb-4 flex-shrink-0">
                    <div className={`w-12 h-12 mx-auto mb-3 rounded-full flex items-center justify-center ${colors.icon}`}>
                      <IconComponent size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{plan.name}</h3>
                    <div className="mb-2">
                      <span className="text-2xl font-bold text-gray-900">{price}</span>
                      {plan.price > 0 && (
                        <span className="text-gray-600 ml-1 text-sm">
                          /{plan.interval}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Features - Flexible Height */}
                  <div className="flex-grow mb-4 overflow-hidden">
                    <h4 className="font-semibold text-gray-900 mb-2 text-sm">Features:</h4>
                    <ul className="space-y-1.5">
                      {plan.features.slice(0, 5).map((feature, index) => (
                        <li key={index} className="flex items-start text-xs">
                          <Check size={12} className="text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-gray-700 leading-tight">{feature}</span>
                        </li>
                      ))}
                      {plan.features.length > 5 && (
                        <li className="text-xs text-gray-500">
                          +{plan.features.length - 5} more features
                        </li>
                      )}
                    </ul>
                  </div>

                  {/* Action Button - Fixed Height */}
                  <button
                    onClick={() => handleUpgrade(plan.id)}
                    disabled={isCurrentPlan || upgradeMutation.isPending}
                    className={`w-full py-2.5 px-4 rounded-lg font-medium transition-colors flex-shrink-0 text-sm ${
                      isCurrentPlan
                        ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                        : colors.button
                    }`}
                  >
                    {upgradeMutation.isPending ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </div>
                    ) : isCurrentPlan ? (
                      'Current Plan'
                    ) : plan.id === 'free' ? (
                      'Get Started Free'
                    ) : (
                      `${user?.subscription_tier?.toLowerCase() === 'free' ? 'Upgrade' : 'Switch'} to ${plan.name}`
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Enhanced Footer */}
          <div className="mt-12">
            {/* Trust Section */}
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8 mb-8">
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <Award className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Trusted by 10,000+ Content Creators</h3>
                <p className="text-gray-600 text-lg max-w-2xl mx-auto">
                  Join thousands of creators who trust our platform for their content needs. 
                  Start with our free plan and scale as you grow.
                </p>
              </div>
              
              {/* Features Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-3">
                    <Shield className="w-6 h-6 text-green-600" />
                  </div>
                  <h4 className="font-semibold text-gray-900 mb-2">Enterprise Security</h4>
                  <p className="text-gray-600 text-sm">Bank-level encryption and secure data handling</p>
                </div>
                
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-3">
                    <Headphones className="w-6 h-6 text-purple-600" />
                  </div>
                  <h4 className="font-semibold text-gray-900 mb-2">24/7 Support</h4>
                  <p className="text-gray-600 text-sm">Expert support whenever you need assistance</p>
                </div>
                
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-orange-100 rounded-lg mb-3">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                  <h4 className="font-semibold text-gray-900 mb-2">No Lock-in</h4>
                  <p className="text-gray-600 text-sm">Cancel anytime, no questions asked</p>
                </div>
              </div>
              
              {/* Money Back Guarantee */}
              <div className="text-center">
                <div className="inline-flex items-center justify-center bg-white rounded-full px-6 py-3 shadow-sm border border-gray-200">
                  <Verified className="w-5 h-5 text-green-500 mr-2" />
                  <span className="font-semibold text-gray-900">30-day money-back guarantee</span>
                </div>
              </div>
            </div>
            
            {/* FAQ Section */}
            <div className="bg-white border border-gray-200 rounded-xl p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6 text-center">Frequently Asked Questions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Can I change plans later?</h4>
                  <p className="text-gray-600 text-sm">Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately.</p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">What payment methods do you accept?</h4>
                  <p className="text-gray-600 text-sm">We accept all major credit cards, PayPal, and bank transfers for annual plans.</p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Is there a setup fee?</h4>
                  <p className="text-gray-600 text-sm">No setup fees, hidden costs, or long-term contracts. Pay only for what you use.</p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Do you offer refunds?</h4>
                  <p className="text-gray-600 text-sm">Yes, we offer a 30-day money-back guarantee on all paid plans.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}