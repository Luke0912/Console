import Razorpay from 'razorpay';
import crypto from 'crypto';
import { config } from '../../config/index.js';

let razorpayClient = null;

function getRazorpayClient() {
    if (!razorpayClient) {
        razorpayClient = new Razorpay({
            key_id: config.razorpay.keyId,
            key_secret: config.razorpay.keySecret,
        });
    }
    return razorpayClient;
}

/**
 * Create a Razorpay order
 */
export async function createOrder({ amount, currency = 'INR', receipt, notes = {} }) {
    const client = getRazorpayClient();

    const order = await client.orders.create({
        amount, // in paise
        currency,
        receipt,
        notes,
    });

    return order;
}

/**
 * Verify Razorpay payment signature
 */
export function verifyPaymentSignature({ orderId, paymentId, signature }) {
    const body = orderId + '|' + paymentId;
    const expectedSignature = crypto
        .createHmac('sha256', config.razorpay.keySecret)
        .update(body)
        .digest('hex');

    return expectedSignature === signature;
}

/**
 * Fetch payment details
 */
export async function fetchPayment(paymentId) {
    const client = getRazorpayClient();
    return client.payments.fetch(paymentId);
}

/**
 * Initiate refund
 */
export async function initiateRefund(paymentId, amount = null) {
    const client = getRazorpayClient();

    const refundOptions = {};
    if (amount) {
        refundOptions.amount = amount;
    }

    return client.payments.refund(paymentId, refundOptions);
}
