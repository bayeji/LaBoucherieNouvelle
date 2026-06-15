// WhatsApp Chat History Import CLI Script - Boucherie Nouvelle
import fs from 'fs';
import path from 'path';
import { supabase } from '../config/supabase';
import { parseWhatsAppMessage, normalizePhoneNumber } from '../modules/whatsapp/parser';

interface ChatMessage {
  dateStr: string;
  sender: string;
  content: string;
}

// Simple hash function to generate consistent mock phone numbers for named contacts
function nameToPhoneNumber(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const phoneSuffix = Math.abs(hash).toString().substring(0, 7).padEnd(7, '0');
  return `+22177${phoneSuffix}`;
}

async function run() {
  const filePathArg = process.argv[2];
  if (!filePathArg) {
    console.error('Error: Please provide the path to the WhatsApp export text file.');
    console.log('Usage: npm run import-whatsapp -- <path-to-file>');
    process.exit(1);
  }

  const absolutePath = path.resolve(filePathArg);
  if (!fs.existsSync(absolutePath)) {
    console.error(`Error: File not found at ${absolutePath}`);
    process.exit(1);
  }

  console.log(`Starting WhatsApp import from: ${absolutePath}`);
  const content = fs.readFileSync(absolutePath, 'utf-8');
  const lines = content.split(/\r?\n/);

  const messages: ChatMessage[] = [];
  let currentMessage: ChatMessage | null = null;

  // Regex rules for matching WhatsApp message headers
  // Rule 1: [15/06/2026, 21:00:00] Sender: Message
  // Rule 2: 15/06/2026, 21:00 - Sender: Message
  const headerRegexs = [
    /^\[(\d{2}\/\d{2}\/\d{4}),?\s+(\d{2}:\d{2}(?::\d{2})?)\]\s+([^:]+):\s+(.*)$/,
    /^(\d{2}\/\d{2}\/\d{4}),?\s+(\d{2}:\d{2}(?::\d{2})?)\s+-\s+([^:]+):\s+(.*)$/
  ];

  for (const line of lines) {
    let matched = false;
    for (const regex of headerRegexs) {
      const match = line.match(regex);
      if (match) {
        if (currentMessage) {
          messages.push(currentMessage);
        }
        currentMessage = {
          dateStr: `${match[1]} ${match[2]}`,
          sender: match[3].trim(),
          content: match[4].trim()
        };
        matched = true;
        break;
      }
    }

    if (!matched && currentMessage) {
      // It is a multiline message body
      currentMessage.content += '\n' + line.trim();
    }
  }

  if (currentMessage) {
    messages.push(currentMessage);
  }

  console.log(`Parsed ${messages.length} total messages from chat export.`);

  // 1. Fetch all products from database to map items
  console.log('Fetching catalog products...');
  const { data: dbProducts, error: prodError } = await supabase
    .from('products')
    .select('id, name, price_per_kg, price_per_unit');

  if (prodError || !dbProducts) {
    console.error('Failed to fetch catalog products. Did you seed the database first?', prodError);
    process.exit(1);
  }

  console.log(`Loaded ${dbProducts.length} products for NLP mapping.`);

  let profilesCreated = 0;
  let messagesLogged = 0;
  let ordersCreated = 0;

  for (const msg of messages) {
    // Determine sender identity (Name or Phone)
    const isPhone = /^\+?[\d\s-]+$/.test(msg.sender);
    let phone = isPhone ? normalizePhoneNumber(msg.sender) : nameToPhoneNumber(msg.sender);
    let name = isPhone ? `Client WhatsApp ${phone.substring(phone.length - 4)}` : msg.sender;

    // Skip messages from the business itself
    if (msg.sender.toLowerCase().includes('boucherie nouvelle') || phone === '+221785364883') {
      continue;
    }

    // 2. Upsert profile
    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .upsert(
        {
          phone,
          name,
          role: 'CLIENT',
          updated_at: new Date().toISOString()
        },
        { onConflict: 'phone' }
      )
      .select()
      .single();

    if (profError) {
      console.error(`Error saving profile for ${name}:`, profError);
      continue;
    }

    profilesCreated++;

    // 3. Log WhatsApp message history
    const messageDate = new Date(msg.dateStr.replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$3-$2-$1'));
    const { error: msgError } = await supabase
      .from('whatsapp_messages')
      .insert({
        phone,
        message_content: msg.content,
        is_incoming: true,
        timestamp: isNaN(messageDate.getTime()) ? new Date().toISOString() : messageDate.toISOString()
      });

    if (!msgError) {
      messagesLogged++;
    }

    // 4. Run NLP parser on content
    const parseResult = parseWhatsAppMessage(msg.content);
    if (parseResult.isOrderIntent && parseResult.items.length > 0) {
      // Verify items match catalog products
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
        const tvaRate = parseFloat(process.env.TVA_RATE || '0.18');
        const tvaAmount = Math.round(totalAmount * tvaRate);
        const orderDate = isNaN(messageDate.getTime()) ? new Date() : messageDate;

        // Insert order as COMPLETED / DELIVERED
        const { data: order, error: orderError } = await supabase
          .from('orders')
          .insert({
            client_id: profile.id,
            customer_name: name,
            customer_phone: phone,
            status: 'DELIVERED',
            pickup_slot: 'WhatsApp Retrait',
            payment_method: 'CASH',
            payment_status: 'PAID',
            total_amount: totalAmount,
            tva_amount: tvaAmount,
            imported_from: 'whatsapp',
            created_at: orderDate.toISOString(),
            updated_at: orderDate.toISOString()
          })
          .select()
          .single();

        if (orderError) {
          console.error('Failed to create order:', orderError);
        } else {
          // Insert order items
          const itemsPayload = orderItemsToInsert.map(it => ({
            ...it,
            order_id: order.id
          }));

          const { error: itemsError } = await supabase
            .from('order_items')
            .insert(itemsPayload);

          if (itemsError) {
            console.error('Failed to insert order items:', itemsError);
          } else {
            ordersCreated++;
          }
        }
      }
    }
  }

  console.log('--- Import completed ---');
  console.log(`Profiles processed/updated: ${profilesCreated}`);
  console.log(`WhatsApp messages logged: ${messagesLogged}`);
  console.log(`Historical orders imported: ${ordersCreated}`);
  process.exit(0);
}

run().catch(err => {
  console.error('Unexpected script failure:', err);
  process.exit(1);
});
