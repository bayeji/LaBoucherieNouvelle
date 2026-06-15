import { Request, Response, Router } from 'express';
import { supabase } from '../../config/supabase';
import { verifyToken, requireStaff } from '../auth/auth';
import { normalizePhoneNumber } from '../whatsapp/parser';

export const ordersRouter = Router();

// Helper interface
interface OrderItemInput {
  product_id: string;
  quantity: number;
  unit: 'KG' | 'UNIT';
}

// 1. CREATE ORDER (Public checkout: app registered or guest)
ordersRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { client_id, customer_name, customer_phone, pickup_slot, payment_method, items } = req.body;

    if (!customer_name || !customer_phone || !pickup_slot || !payment_method || !items || items.length === 0) {
      return res.status(400).json({ error: 'Missing required checkout information.' });
    }

    const normalizedPhone = normalizePhoneNumber(customer_phone);

    // Resolve prices from DB
    const { data: dbProducts, error: prodErr } = await supabase
      .from('products')
      .select('id, price_per_kg, price_per_unit, availability');

    if (prodErr || !dbProducts) {
      return res.status(500).json({ error: 'Failed to retrieve catalog pricing.' });
    }

    let totalAmount = 0;
    const itemsToInsert: any[] = [];

    // Check item constraints and compute totals
    for (const item of items as OrderItemInput[]) {
      const dbProd = dbProducts.find(p => p.id === item.product_id);
      if (!dbProd) {
        return res.status(400).json({ error: `Product with ID ${item.product_id} not found.` });
      }

      if (dbProd.availability === 'OUT_OF_STOCK') {
        return res.status(400).json({ error: `Product is currently out of stock.` });
      }

      const price = item.unit === 'KG' ? dbProd.price_per_kg : dbProd.price_per_unit;
      if (!price) {
        return res.status(400).json({ error: `Selected pricing unit (${item.unit}) is unavailable for this product.` });
      }

      const lineCost = Math.round(price * item.quantity);
      totalAmount += lineCost;

      itemsToInsert.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit: item.unit,
        price_at_order: price
      });
    }

    // Compute TVA amount using configurable rate (defaults to 18% if not provided)
    const tvaRate = parseFloat(process.env.TVA_RATE || '0.18');
    const tvaAmount = Math.round(totalAmount * tvaRate);

    // Insert Order header
    const { data: newOrder, error: orderErr } = await supabase
      .from('orders')
      .insert({
        client_id: client_id || null,
        customer_name,
        customer_phone: normalizedPhone,
        pickup_slot,
        payment_method,
        payment_status: payment_method === 'CASH' ? 'PENDING' : 'PENDING',
        status: 'RECEIVED',
        total_amount: totalAmount,
        tva_amount: tvaAmount,
        imported_from: 'app'
      })
      .select()
      .single();

    if (orderErr) {
      return res.status(500).json({ error: orderErr.message });
    }

    // Attach order ID to items and insert
    const itemsPayload = itemsToInsert.map(it => ({
      ...it,
      order_id: newOrder.id
    }));

    const { error: itemsErr } = await supabase
      .from('order_items')
      .insert(itemsPayload);

    if (itemsErr) {
      // Cleanup orphan order header
      await supabase.from('orders').delete().eq('id', newOrder.id);
      return res.status(500).json({ error: 'Failed to record order items.' });
    }

    return res.status(201).json({
      message: 'Order placed successfully',
      order: newOrder,
      items: itemsPayload
    });
  } catch (err) {
    console.error('Order creation error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. GET ORDERS (STAFF lists all, CLIENT lists their own)
ordersRouter.get('/', verifyToken, async (req: any, res: Response) => {
  try {
    const { role, id: userId } = req.user;

    let query = supabase.from('orders').select('*, order_items(*, products(*))');

    if (role !== 'STAFF' && role !== 'ADMIN') {
      // Regular client can only see their own orders
      query = query.eq('client_id', userId);
    }

    const { data: orders, error } = await query.order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json(orders);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. GET ORDER BY ID
ordersRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data: order, error } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))')
      .eq('id', id)
      .single();

    if (error || !order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    return res.status(200).json(order);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. UPDATE ORDER STATUS (Staff/Admin only)
// Statuses: DRAFT -> RECEIVED -> PREPARING -> READY -> DELIVERED or CANCELLED
ordersRouter.patch('/:id/status', verifyToken, requireStaff, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, payment_status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status update parameter required.' });
    }

    const updateFields: any = { status };
    if (payment_status) {
      updateFields.payment_status = payment_status;
    }

    // If a DRAFT order (WhatsApp) is approved (moves to RECEIVED), we can confirm it
    const { data: order, error } = await supabase
      .from('orders')
      .update(updateFields)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    console.log(`Order ${id} status updated to ${status}. Triggering notifications...`);

    // FCM Notification wrapper hook (Fires async and fails gracefully)
    // Send status notification here...

    return res.status(200).json(order);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});
