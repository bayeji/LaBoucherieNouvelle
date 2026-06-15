import { Request, Response, Router } from 'express';
import { supabase } from '../../config/supabase';
import { verifyToken, requireStaff } from '../auth/auth';

export const catalogRouter = Router();

// 1. GET ALL CATEGORIES
catalogRouter.get('/categories', async (req: Request, res: Response) => {
  try {
    const { data: categories, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json(categories);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. GET ALL PRODUCTS
catalogRouter.get('/products', async (req: Request, res: Response) => {
  try {
    const { category_id } = req.query;

    let query = supabase.from('products').select('*, categories(*)');

    if (category_id) {
      query = query.eq('category_id', category_id as string);
    }

    const { data: products, error } = await query.order('name', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json(products);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. ADD NEW PRODUCT (Staff/Admin only)
catalogRouter.post('/products', verifyToken, requireStaff, async (req: Request, res: Response) => {
  try {
    const { name, description, category_id, price_per_kg, price_per_unit, image_url, availability, is_promoted, original_price } = req.body;

    if (!name || (!price_per_kg && !price_per_unit)) {
      return res.status(400).json({ error: 'Product name and at least one pricing option are required.' });
    }

    const { data: product, error } = await supabase
      .from('products')
      .insert({
        name,
        description,
        category_id,
        price_per_kg,
        price_per_unit,
        image_url,
        availability: availability || 'AVAILABLE',
        is_promoted: is_promoted || false,
        original_price
      })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json(product);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. UPDATE PRODUCT AVAILABILITY (Staff/Admin only)
catalogRouter.put('/products/:id/availability', verifyToken, requireStaff, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { availability } = req.body; // AVAILABLE, OUT_OF_STOCK, LIMITED_STOCK

    if (!availability) {
      return res.status(400).json({ error: 'Availability value required.' });
    }

    const { data: product, error } = await supabase
      .from('products')
      .update({ availability })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json(product);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});
