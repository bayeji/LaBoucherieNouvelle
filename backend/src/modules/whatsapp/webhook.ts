import { Request, Response, Router } from 'express';
import { supabase } from '../../config/supabase';
import { parseWhatsAppMessage, normalizePhoneNumber } from './parser';

export const whatsappRouter = Router();

// 1. WhatsApp Webhook Validation Handshake (GET /webhooks/whatsapp)
whatsappRouter.get('/', (req: Request, res: Response) => {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'boucherie_nouvelle_verify_token_12345';
  
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === verifyToken) {
      console.log('WhatsApp Webhook verified successfully.');
      return res.status(200).send(challenge);
    } else {
      console.warn('WhatsApp Webhook verification failed: Token mismatch.');
      return res.sendStatus(403);
    }
  }
  return res.sendStatus(400);
});

// 2. WhatsApp Message Webhook Receiver (POST /webhooks/whatsapp)
whatsappRouter.post('/', async (req: Request, res: Response) => {
  try {
    const body = req.body;

    // Log the structure for debugging/developer visibility
    console.log('Received WhatsApp Webhook body:', JSON.stringify(body, null, 2));

    // Check if this is a message status update or actual message
    if (!body.object || !body.entry || body.entry.length === 0) {
      return res.status(200).send('EVENT_RECEIVED'); // Not a standard Meta payload, but acknowledge
    }

    const entry = body.entry[0];
    if (!entry.changes || entry.changes.length === 0) {
      return res.status(200).send('EVENT_RECEIVED');
    }

    const change = entry.changes[0];
    if (change.field !== 'messages') {
      return res.status(200).send('EVENT_RECEIVED');
    }

    const value = change.value;
    if (!value.messages || value.messages.length === 0) {
      return res.status(200).send('EVENT_RECEIVED');
    }

    const message = value.messages[0];
    const contact = value.contacts ? value.contacts[0] : null;

    if (message.type !== 'text') {
      console.log(`Received WhatsApp message of type ${message.type}. Skipping NLP parser.`);
      return res.status(200).send('EVENT_RECEIVED');
    }

    const messageText = message.text.body;
    const rawFrom = message.from; // Sender's phone number
    const normalizedPhone = normalizePhoneNumber(rawFrom);
    const customerName = contact?.profile?.name || `Client WhatsApp ${normalizedPhone.substring(normalizedPhone.length - 4)}`;

    console.log(`Incoming WhatsApp message from ${customerName} (${normalizedPhone}): "${messageText}"`);

    // A. Log WhatsApp Message in DB
    const { error: msgErr } = await supabase
      .from('whatsapp_messages')
      .insert({
        phone: normalizedPhone,
        message_content: messageText,
        is_incoming: true
      });

    if (msgErr) {
      console.error('Failed to log WhatsApp message in database:', msgErr);
    }

    // B. Check or create client profile
    let { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('phone', normalizedPhone)
      .single();

    if (!profile) {
      const { data: newProfile, error: profErr } = await supabase
        .from('profiles')
        .insert({
          phone: normalizedPhone,
          name: customerName,
          role: 'CLIENT'
        })
        .select()
        .single();
      
      if (profErr) {
        console.error('Failed to create customer profile from webhook:', profErr);
      } else {
        profile = newProfile;
      }
    }

    // C. Run NLP parser for order intent
    const parseResult = parseWhatsAppMessage(messageText);
    if (parseResult.isOrderIntent && parseResult.items.length > 0) {
      console.log(`Order intent detected from ${normalizedPhone}. Extracting items...`, parseResult.items);

      // Load products to verify catalog names
      const { data: dbProducts } = await supabase
        .from('products')
        .select('id, name, price_per_kg, price_per_unit');

      if (dbProducts && dbProducts.length > 0) {
        const orderItemsToInsert: any[] = [];
        let totalAmount = 0;

        for (const item of parseResult.items) {
          const matchedProduct = dbProducts.find(p => p.name === item.productName);
          if (matchedProduct) {
            const price = matchedProduct.price_per_kg || matchedProduct.price_per_unit || 0;
            const lineCost = Math.round(price * item.quantity);

            orderItemsToInsert.push({
              product_id: matchedProduct.id,
              quantity: item.quantity,
              unit: item.unit,
              price_at_order: price
            });
            totalAmount += lineCost;
          }
        }

        if (orderItemsToInsert.length > 0) {
          const tvaAmount = Math.round(totalAmount * 0.18);

          // Create order as DRAFT status (requires STAFF approval)
          const { data: order, error: orderErr } = await supabase
            .from('orders')
            .insert({
              client_id: profile?.id || null,
              customer_name: customerName,
              customer_phone: normalizedPhone,
              status: 'DRAFT',
              pickup_slot: 'WhatsApp Retrait (Non confirmé)',
              payment_method: 'CASH',
              payment_status: 'PENDING',
              total_amount: totalAmount,
              tva_amount: tvaAmount,
              imported_from: 'whatsapp'
            })
            .select()
            .single();

          if (orderErr) {
            console.error('Failed to auto-create draft order from WhatsApp webhook:', orderErr);
          } else {
            // Insert order items
            const itemsPayload = orderItemsToInsert.map(it => ({
              ...it,
              order_id: order.id
            }));

            const { error: itemsErr } = await supabase
              .from('order_items')
              .insert(itemsPayload);

            if (itemsErr) {
              console.error('Failed to link items to draft order:', itemsErr);
            } else {
              console.log(`Draft order ${order.id} successfully created for ${customerName} via WhatsApp webhook.`);
              // Here you can implement push notification alerts to STAFF dashboard
            }
          }
        }
      }
    }

    return res.status(200).send('EVENT_RECEIVED');
  } catch (error) {
    console.error('Error handling WhatsApp webhook payload:', error);
    return res.status(500).send('Internal Server Error');
  }
});
