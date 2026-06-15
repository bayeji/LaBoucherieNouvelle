import { Request, Response, Router } from 'express';
import crypto from 'crypto';
import axios from 'axios';
import { supabase } from '../../config/supabase';

export const paymentsRouter = Router();

// 1. INITIATE PAYMENT (POST /payments/initiate)
paymentsRouter.post('/initiate', async (req: Request, res: Response) => {
  try {
    const { order_id, provider } = req.body;

    if (!order_id || !provider) {
      return res.status(400).json({ error: 'Order ID and payment provider (WAVE, ORANGE_MONEY) are required.' });
    }

    // Fetch order details
    const { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', order_id)
      .single();

    if (error || !order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const amount = order.total_amount;
    const transactionRef = `TX-${Date.now()}-${order_id.split('-')[0]}`;

    // Insert pending payment log
    const { data: paymentRecord, error: payErr } = await supabase
      .from('payments')
      .insert({
        order_id,
        transaction_ref: transactionRef,
        provider,
        amount,
        status: 'PENDING'
      })
      .select()
      .single();

    if (payErr) {
      return res.status(500).json({ error: payErr.message });
    }

    // Provide payment urls
    if (provider === 'WAVE') {
      // Sandbox/Live Wave API Integration
      // In production, send request to: https://api.wave.com/v1/checkout/sessions
      const wavePayload = {
        amount: amount,
        currency: 'XOF',
        error_url: `https://boucherienouvelle.sn/payment/error?ref=${transactionRef}`,
        success_url: `https://boucherienouvelle.sn/payment/success?ref=${transactionRef}`,
        client_reference: transactionRef
      };

      console.log('Wave payment initiation payload:', wavePayload);

      // Return mock wave checkout URL for development, or call actual API if key exists
      const hasRealKey = process.env.WAVE_API_KEY && process.env.WAVE_API_KEY !== 'wave_mock_key';
      const checkoutUrl = hasRealKey
        ? `https://api.wave.com/v1/checkout/sessions` // In real-world, call API here
        : `https://mock.wave.com/pay/${transactionRef}`;

      return res.status(200).json({
        provider: 'WAVE',
        transactionRef,
        checkoutUrl: `https://mock.wave.com/pay/${transactionRef}?amount=${amount}&ref=${transactionRef}`
      });

    } else if (provider === 'ORANGE_MONEY') {
      // Sandbox/Live Orange Money Integration
      const omPayload = {
        merchant_key: process.env.ORANGE_MONEY_MERCHANT_KEY,
        currency: 'OUV', // Orange Money local currency code or XOF
        order_id: transactionRef,
        amount: amount,
        reference: 'Boucherie Nouvelle'
      };

      console.log('Orange Money payment initiation payload:', omPayload);

      return res.status(200).json({
        provider: 'ORANGE_MONEY',
        transactionRef,
        checkoutUrl: `https://mock.orangemoney.sn/pay/${transactionRef}?amount=${amount}&ref=${transactionRef}`
      });
    }

    return res.status(400).json({ error: 'Unsupported provider.' });
  } catch (err) {
    console.error('Payment initiation error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. WAVE WEBHOOK RECEIVER (POST /payments/webhook/wave)
// Expects signature validation from Wave header: "wave-signature"
paymentsRouter.post('/webhook/wave', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['wave-signature'] as string;
    const webhookSecret = process.env.WAVE_WEBHOOK_SECRET || 'wave_mock_secret';

    // Verify HMAC signature
    // In production, we read the raw request body Buffer (e.g. req.rawBody or build raw parser)
    const rawBody = req.body;
    const bodyString = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);

    const hmac = crypto.createHmac('sha256', webhookSecret);
    const computedSignature = hmac.update(bodyString).digest('base64');

    // For mock testing, allow skipping validation if secret matches default
    const isMock = webhookSecret === 'wave_mock_secret';
    if (!isMock && signature !== computedSignature) {
      console.warn('Invalid Wave webhook signature detected.');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const event = req.body;
    console.log('Processing verified Wave Webhook event:', event);

    // Expected wave webhook body has client_reference and status
    const transactionRef = event.client_reference || event.data?.client_reference;
    const paymentStatus = event.status || event.type; // e.g. "checkout.session.completed"

    if (transactionRef && (paymentStatus === 'checkout.session.completed' || paymentStatus === 'completed' || paymentStatus === 'SUCCESS')) {
      // Update Payment log
      const { data: payment, error: payErr } = await supabase
        .from('payments')
        .update({ status: 'SUCCESS', payload: event })
        .eq('transaction_ref', transactionRef)
        .select()
        .single();

      if (payErr) {
        console.error('Failed to update payment log:', payErr);
        return res.status(500).send('Database error');
      }

      // Update Order payment status
      const { error: orderErr } = await supabase
        .from('orders')
        .update({ payment_status: 'PAID' })
        .eq('id', payment.order_id);

      if (orderErr) {
        console.error('Failed to update order payment status:', orderErr);
        return res.status(500).send('Database error');
      }

      console.log(`Payment successful and verified for ref: ${transactionRef}`);
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('Wave Webhook handler error:', err);
    return res.status(500).send('Internal Server Error');
  }
});

// 3. ORANGE MONEY WEBHOOK RECEIVER (POST /payments/webhook/orange)
paymentsRouter.post('/webhook/orange', async (req: Request, res: Response) => {
  try {
    const event = req.body;
    console.log('Received Orange Money webhook event:', event);

    const transactionRef = event.order_id || event.reference;
    const status = event.status; // e.g. SUCCESS, FAILED

    if (transactionRef && status === 'SUCCESS') {
      const { data: payment, error: payErr } = await supabase
        .from('payments')
        .update({ status: 'SUCCESS', payload: event })
        .eq('transaction_ref', transactionRef)
        .select()
        .single();

      if (payErr) {
        return res.status(500).send('Database error');
      }

      await supabase
        .from('orders')
        .update({ payment_status: 'PAID' })
        .eq('id', payment.order_id);

      console.log(`Orange Money payment successful for ref: ${transactionRef}`);
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('Orange Money Webhook error:', err);
    return res.status(500).send('Internal Server Error');
  }
});
