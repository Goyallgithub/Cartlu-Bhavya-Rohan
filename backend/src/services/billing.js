import { isDevMode, devStore } from '../db/devStore.js';

const MONTHLY_FEE = 89;
const PER_ORDER_FEE = 12;
const MONTHLY_INCLUDED_ORDERS = 8;

export function calculateOrderFee(planType, ordersThisMonth) {
  if (planType === 'monthly') {
    if (ordersThisMonth <= MONTHLY_INCLUDED_ORDERS) return 0;
    return PER_ORDER_FEE;
  }
  return PER_ORDER_FEE;
}

export function getBillingConstants() {
  return {
    monthlyFee: MONTHLY_FEE,
    perOrderFee: PER_ORDER_FEE,
    monthlyIncludedOrders: MONTHLY_INCLUDED_ORDERS,
  };
}

export async function processDeliveredOrderBilling(_supabase, order) {
  if (isDevMode) {
    const plan = devStore.billing.getPlan(order.customer_id);
    const planType = plan?.plan_type || 'pay_per_order';
    const updated = devStore.billing.incrementOrders(order.customer_id);
    const feeAmount = calculateOrderFee(planType, updated.orders_this_month);

    if (feeAmount > 0) {
      devStore.billing.addTransaction({
        customer_id: order.customer_id,
        order_id: order.id,
        fee_amount: feeAmount,
        plan_type: planType,
      });
    }

    return { feeAmount, ordersThisMonth: updated.orders_this_month, planType };
  }

  const supabase = _supabase;
  const { data: plan, error: planError } = await supabase
    .from('customer_plans')
    .select('*')
    .eq('customer_id', order.customer_id)
    .single();

  if (planError && planError.code !== 'PGRST116') throw planError;

  const planType = plan?.plan_type || 'pay_per_order';
  const ordersThisMonth = plan?.orders_this_month || 0;
  const newCount = ordersThisMonth + 1;
  const feeAmount = calculateOrderFee(planType, newCount);

  if (plan) {
    await supabase.from('customer_plans').update({ orders_this_month: newCount }).eq('customer_id', order.customer_id);
  } else {
    await supabase.from('customer_plans').insert({
      customer_id: order.customer_id,
      plan_type: 'pay_per_order',
      orders_this_month: newCount,
    });
  }

  if (feeAmount > 0) {
    await supabase.from('transactions').insert({
      customer_id: order.customer_id,
      order_id: order.id,
      fee_amount: feeAmount,
      plan_type: planType,
    });
  }

  return { feeAmount, ordersThisMonth: newCount, planType };
}
