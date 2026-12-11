import type { Order, OrderItem, PublicOrder, PublicOrderItem } from "@/lib/types";

function toPublicOrderItem(item: OrderItem): PublicOrderItem {
  return {
    id: item.id,
    title: item.title,
    url: item.url,
    qty: item.qty,
    status: item.status,
    price: item.price,
    shippingFeeThb: item.shippingFeeThb,
    checkOk: item.checkOk,
    checkNote: item.checkNote,
    customerNote: item.customerNote,
    cancelNote: item.cancelNote,
    categoryName: item.categoryName,
  };
}

/** Strips agent-only cost, staff assignee, and catalog/category IDs before customer rendering. */
export function stripInternalOrderFields(order: Order): Order {
  return {
    id: order.id,
    code: order.code,
    customerPhone: "—",
    customerName: order.customerName,
    productPaymentStatus: order.productPaymentStatus,
    cargoPaymentStatus: order.cargoPaymentStatus,
    fulfillment: order.fulfillment,
    items: order.items.map(toPublicOrderItem),
    productInvoice: order.productInvoice,
    cargoInvoice: order.cargoInvoice,
    publicToken: order.publicToken,
    createdAt: order.createdAt,
  };
}

export function toPublicOrder(order: Order, shopName: string): PublicOrder {
  return {
    id: order.id,
    code: order.code,
    customerName: order.customerName,
    productPaymentStatus: order.productPaymentStatus,
    cargoPaymentStatus: order.cargoPaymentStatus,
    fulfillment: order.fulfillment,
    items: order.items.map(toPublicOrderItem),
    productInvoice: order.productInvoice,
    cargoInvoice: order.cargoInvoice,
    publicToken: order.publicToken,
    createdAt: order.createdAt,
    shopName,
  };
}
