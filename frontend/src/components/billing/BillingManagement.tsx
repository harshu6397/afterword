import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  CreditCardIcon, 
  DocumentTextIcon, 
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XMarkIcon,
  CalendarIcon,
  BanknotesIcon,
  ArrowTrendingUpIcon,
  ShieldCheckIcon,
  StarIcon,
  ClockIcon,
  ChartBarIcon,
  DocumentArrowDownIcon,
  EyeIcon,
  Cog6ToothIcon,
  SparklesIcon,
  FireIcon
} from '@heroicons/react/24/outline';
import {
  CheckCircleIcon as CheckCircleIconSolid,
  StarIcon as StarIconSolid
} from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import apiClient from '../../lib/api';
import { formatPrice, subscriptionPlans } from '../../lib/stripe';
import { useAuth } from '../../contexts/AuthContext';

export function BillingManagement() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Fetch Stripe subscription status
  const { data: subscriptionStatus, isLoading: statusLoading } = useQuery({
    queryKey: ['stripe-subscription-status'],
    queryFn: () => apiClient.getStripeSubscriptionStatus(),
    enabled: !!user
  });

  // Fetch payment methods
  const { data: paymentMethods, isLoading: paymentLoading } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => apiClient.getPaymentMethods(),
    enabled: !!user
  });

  // Fetch invoices
  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => apiClient.getInvoices(5),
    enabled: !!user
  });

  // Fetch usage limits
  const { data: usageData, isLoading: usageLoading } = useQuery({
    queryKey: ['usage-limits'],
    queryFn: () => apiClient.getUsageLimits(),
    enabled: !!user
  });


  // Create billing portal session
  const billingPortalMutation = useMutation({
    mutationFn: () => apiClient.createBillingPortalSession({
      return_url: window.location.origin + '/settings'
    }),
    onSuccess: (data) => {
      window.location.href = data.portal_url;
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to open billing portal');
    }
  });

  // Cancel subscription
  const cancelMutation = useMutation({
    mutationFn: (subscriptionId: string) => 
      apiClient.cancelStripeSubscription(subscriptionId, true),
    onSuccess: () => {
      toast.success('Subscription cancelled successfully');
      queryClient.invalidateQueries({ queryKey: ['stripe-subscription-status'] });
      setShowCancelModal(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to cancel subscription');
    }
  });

  const currentPlan = subscriptionPlans.find(plan => 
    plan.id === user?.subscription_tier?.toLowerCase()
  );

  const activeSubscription = subscriptionStatus?.subscriptions?.[0];


  const handleManageBilling = () => {
    billingPortalMutation.mutate();
  };

  const handleCancelSubscription = () => {
    if (activeSubscription?.id) {
      cancelMutation.mutate(activeSubscription.id);
    }
  };

  // Helper functions for progress calculations
  const getUsagePercentage = (used: number, limit: number) => {
    if (!used || !limit || limit === -1) return 0; // Unlimited or undefined
    return Math.min((used / limit) * 100, 100);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  const getProgressBgColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-50';
    if (percentage >= 70) return 'bg-yellow-50';
    return 'bg-blue-50';
  };

  const formatUsageCount = (count: number) => {
    return (count || 0).toLocaleString();
  };


  if (statusLoading || usageLoading) {
    return (
      <div className="space-y-8">
        {/* Loading skeleton */}
        <div className="animate-pulse">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8">
            <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white rounded-xl p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-2 bg-gray-200 rounded w-full"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Section - Current Plan */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-blue-800"></div>
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative bg-gradient-to-r from-blue-600/90 to-purple-600/90 rounded-2xl p-8 text-white">
          {currentPlan ? (
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="mb-6 lg:mb-0">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-white/20 rounded-lg">
                    {currentPlan.id === 'free' ? (
                      <ShieldCheckIcon className="w-6 h-6" />
                    ) : currentPlan.id === 'essential' ? (
                      <StarIcon className="w-6 h-6" />
                    ) : currentPlan.id === 'advanced' ? (
                      <SparklesIcon className="w-6 h-6" />
                    ) : (
                      <FireIcon className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{currentPlan.name} Plan</h2>
                    {subscriptionStatus?.has_subscription && (
                      <div className="flex items-center space-x-2 mt-1">
                        <CheckCircleIconSolid className="w-4 h-4 text-green-400" />
                        <span className="text-green-200 text-sm font-medium">Active Subscription</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-baseline space-x-2 mb-2">
                  <span className="text-4xl font-bold">
                    {formatPrice(currentPlan.price, currentPlan.currency)}
                  </span>
                  {currentPlan.price > 0 && (
                    <span className="text-blue-200 text-lg">/{currentPlan.interval}</span>
                  )}
                </div>
                
                {activeSubscription && activeSubscription.current_period_end && (
                  <div className="flex items-center space-x-2 text-blue-200">
                    <CalendarIcon className="w-4 h-4" />
                    <span className="text-sm">
                      Next billing: {(() => {
                        try {
                          const date = new Date(activeSubscription.current_period_end * 1000);
                          return date.toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                          });
                        } catch (error) {
                          console.error('Error formatting billing date:', error);
                          return 'Date unavailable';
                        }
                      })()}
                    </span>
                  </div>
                )}
                
                {/* Show subscription status info */}
                {activeSubscription && (
                  <div className="flex items-center space-x-4 text-blue-200 text-xs mt-2">
                    <span>Status: {activeSubscription.status?.charAt(0).toUpperCase() + activeSubscription.status?.slice(1)}</span>
                    {activeSubscription.cancel_at_period_end && (
                      <span className="flex items-center gap-1 text-yellow-200"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Cancels at period end</span>
                    )}
                  </div>
                )}
              </div>
              
              {subscriptionStatus?.has_subscription && (
                <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                  <button
                    onClick={handleManageBilling}
                    disabled={billingPortalMutation.isPending}
                    className="px-6 py-3 bg-white text-blue-600 rounded-xl font-semibold hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 transition-colors"
                  >
                    <Cog6ToothIcon className="w-5 h-5" />
                    <span>Manage Billing</span>
                  </button>
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="px-6 py-3 bg-red-500/20 text-red-100 rounded-xl font-semibold hover:bg-red-500/30 flex items-center justify-center space-x-2 transition-colors"
                  >
                    <XMarkIcon className="w-5 h-5" />
                    <span>Cancel Plan</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <ExclamationTriangleIcon className="w-16 h-16 text-white/70 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">No Active Plan</h2>
              <p className="text-blue-200">Subscribe to unlock premium features</p>
            </div>
          )}
        </div>
      </div>

      {/* Usage Analytics */}
      {usageData && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-900 flex items-center space-x-2">
              <ChartBarIcon className="w-6 h-6 text-blue-600" />
              <span>Usage Analytics</span>
            </h3>
            <div className="text-sm text-gray-500">
              Current billing period
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Content Generation */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${getProgressBgColor(getUsagePercentage(usageData.content_generation_used || 0, usageData.content_generation_limit || 0))}`}>
                    <DocumentTextIcon className={`w-5 h-5 ${
                      getUsagePercentage(usageData.content_generation_used || 0, usageData.content_generation_limit || 0) >= 90 
                        ? 'text-red-600' 
                        : getUsagePercentage(usageData.content_generation_used || 0, usageData.content_generation_limit || 0) >= 70 
                        ? 'text-yellow-600' 
                        : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Content</h4>
                    <p className="text-sm text-gray-500">Generated</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-gray-900">
                    {formatUsageCount(usageData.content_generation_used || 0)}
                  </span>
                  <span className="text-sm text-gray-500">
                    / {(usageData.content_generation_limit || 0) === -1 ? '∞' : formatUsageCount(usageData.content_generation_limit || 0)}
                  </span>
                </div>
                {(usageData.content_generation_limit || 0) !== -1 && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(getUsagePercentage(usageData.content_generation_used || 0, usageData.content_generation_limit || 0))}`}
                      style={{width: `${getUsagePercentage(usageData.content_generation_used || 0, usageData.content_generation_limit || 0)}%`}}
                    ></div>
                  </div>
                )}
              </div>
            </div>

            {/* Folders */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${getProgressBgColor(getUsagePercentage(usageData.folder_used || 0, usageData.folder_limit || 0))}`}>
                    <DocumentArrowDownIcon className={`w-5 h-5 ${
                      getUsagePercentage(usageData.folder_used || 0, usageData.folder_limit || 0) >= 90 
                        ? 'text-red-600' 
                        : getUsagePercentage(usageData.folder_used || 0, usageData.folder_limit || 0) >= 70 
                        ? 'text-yellow-600' 
                        : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Folders</h4>
                    <p className="text-sm text-gray-500">Created</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-gray-900">
                    {formatUsageCount(usageData.folder_used || 0)}
                  </span>
                  <span className="text-sm text-gray-500">
                    / {(usageData.folder_limit || 0) === -1 ? '∞' : formatUsageCount(usageData.folder_limit || 0)}
                  </span>
                </div>
                {(usageData.folder_limit || 0) !== -1 && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(getUsagePercentage(usageData.folder_used || 0, usageData.folder_limit || 0))}`}
                      style={{width: `${getUsagePercentage(usageData.folder_used || 0, usageData.folder_limit || 0)}%`}}
                    ></div>
                  </div>
                )}
              </div>
            </div>

            {/* Share Links */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${getProgressBgColor(getUsagePercentage(usageData.share_links_used || 0, usageData.share_links_limit || 0))}`}>
                    <EyeIcon className={`w-5 h-5 ${
                      getUsagePercentage(usageData.share_links_used || 0, usageData.share_links_limit || 0) >= 90 
                        ? 'text-red-600' 
                        : getUsagePercentage(usageData.share_links_used || 0, usageData.share_links_limit || 0) >= 70 
                        ? 'text-yellow-600' 
                        : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Shares</h4>
                    <p className="text-sm text-gray-500">This month</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-gray-900">
                    {formatUsageCount(usageData.share_links_used || 0)}
                  </span>
                  <span className="text-sm text-gray-500">
                    / {(usageData.share_links_limit || 0) === -1 ? '∞' : formatUsageCount(usageData.share_links_limit || 0)}
                  </span>
                </div>
                {(usageData.share_links_limit || 0) !== -1 && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(getUsagePercentage(usageData.share_links_used || 0, usageData.share_links_limit || 0))}`}
                      style={{width: `${getUsagePercentage(usageData.share_links_used || 0, usageData.share_links_limit || 0)}%`}}
                    ></div>
                  </div>
                )}
              </div>
            </div>

            {/* Exports */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${getProgressBgColor(getUsagePercentage(usageData.export_used || 0, usageData.export_limit || 0))}`}>
                    <ArrowTrendingUpIcon className={`w-5 h-5 ${
                      getUsagePercentage(usageData.export_used || 0, usageData.export_limit || 0) >= 90 
                        ? 'text-red-600' 
                        : getUsagePercentage(usageData.export_used || 0, usageData.export_limit || 0) >= 70 
                        ? 'text-yellow-600' 
                        : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Exports</h4>
                    <p className="text-sm text-gray-500">This month</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-gray-900">
                    {formatUsageCount(usageData.export_used || 0)}
                  </span>
                  <span className="text-sm text-gray-500">
                    / {(usageData.export_limit || 0) === -1 ? '∞' : formatUsageCount(usageData.export_limit || 0)}
                  </span>
                </div>
                {(usageData.export_limit || 0) !== -1 && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(getUsagePercentage(usageData.export_used || 0, usageData.export_limit || 0))}`}
                      style={{width: `${getUsagePercentage(usageData.export_used || 0, usageData.export_limit || 0)}%`}}
                    ></div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment & Billing Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Payment Methods */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <CreditCardIcon className="w-5 h-5 text-blue-600" />
              <span>Payment Methods</span>
            </h3>
            {subscriptionStatus?.has_subscription && (
              <button
                onClick={handleManageBilling}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Manage
              </button>
            )}
          </div>
          
          {paymentLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ) : paymentMethods?.payment_methods && paymentMethods.payment_methods.length > 0 ? (
            <div className="space-y-4">
              {paymentMethods.payment_methods.map((method: any, index: number) => (
                <div key={index} className="flex items-center p-4 bg-gray-50 rounded-lg border">
                  <div className="flex items-center space-x-3 flex-1">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <CreditCardIcon className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        •••• •••• •••• {method.card?.last4}
                      </p>
                      <p className="text-sm text-gray-500">
                        {method.card?.brand?.charAt(0).toUpperCase() + method.card?.brand?.slice(1)} • Expires {method.card?.exp_month}/{method.card?.exp_year}
                      </p>
                    </div>
                  </div>
                  <CheckCircleIconSolid className="w-5 h-5 text-green-500" />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CreditCardIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-4">No payment methods found</p>
              {subscriptionStatus?.has_subscription && (
                <button
                  onClick={handleManageBilling}
                  className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                >
                  Add Payment Method
                </button>
              )}
            </div>
          )}
        </div>

        {/* Recent Invoices */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <DocumentTextIcon className="w-5 h-5 text-blue-600" />
              <span>Recent Invoices</span>
            </h3>
            {subscriptionStatus?.has_subscription && (
              <button
                onClick={handleManageBilling}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                View All
              </button>
            )}
          </div>
          
          {invoicesLoading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          ) : invoices?.invoices && invoices.invoices.length > 0 ? (
            <div className="space-y-4">
              {invoices.invoices.map((invoice: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <BanknotesIcon className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {new Date(invoice.created * 1000).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                      <p className="text-sm text-gray-500">
                        Invoice #{invoice.number}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      ${(invoice.amount_paid / 100).toFixed(2)}
                    </p>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      invoice.status === 'paid' 
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      <CheckCircleIconSolid className="w-3 h-3 mr-1" />
                      {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <DocumentTextIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No invoices yet</p>
              <p className="text-sm text-gray-400 mt-1">Your billing history will appear here</p>
            </div>
          )}
        </div>
      </div>

      {/* Enhanced Cancel Subscription Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 relative">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <XMarkIcon className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Cancel Subscription</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to cancel your subscription? You'll continue to have access 
                until the end of your current billing period, then your account will be downgraded to the free plan.
              </p>
              
              {activeSubscription && activeSubscription.current_period_end && (
                <div className="bg-blue-50 rounded-lg p-4 mb-6">
                  <div className="flex items-center justify-center space-x-2 text-blue-700">
                    <ClockIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      Access until {new Date(activeSubscription.current_period_end * 1000).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition-colors"
              >
                Keep Subscription
              </button>
              <button
                onClick={handleCancelSubscription}
                disabled={cancelMutation.isPending}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 font-medium transition-colors"
              >
                {cancelMutation.isPending ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Cancelling...</span>
                  </div>
                ) : (
                  'Cancel Subscription'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}