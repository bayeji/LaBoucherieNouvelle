// WhatsApp Message NLP Parser - Boucherie Nouvelle

export interface ParsedItem {
  productName: string;
  quantity: number;
  unit: 'KG' | 'UNIT';
}

export interface ParseResult {
  isOrderIntent: boolean;
  items: ParsedItem[];
  customerPhone?: string;
  customerName?: string;
}

// Map of keywords to standardized catalog product names
export const PRODUCT_DICTIONARY: { [key: string]: { name: string; defaultUnit: 'KG' | 'UNIT' } } = {
  filet: { name: 'Filet de bœuf', defaultUnit: 'KG' },
  'filet de boeuf': { name: 'Filet de bœuf', defaultUnit: 'KG' },
  'filet de bœuf': { name: 'Filet de bœuf', defaultUnit: 'KG' },
  cote: { name: 'Côte de bœuf', defaultUnit: 'KG' },
  côte: { name: 'Côte de bœuf', defaultUnit: 'KG' },
  'cote de boeuf': { name: 'Côte de bœuf', defaultUnit: 'KG' },
  'côte de bœuf': { name: 'Côte de bœuf', defaultUnit: 'KG' },
  gigot: { name: 'Gigot d\'agneau', defaultUnit: 'KG' },
  'gigot agneau': { name: 'Gigot d\'agneau', defaultUnit: 'KG' },
  'gigot d\'agneau': { name: 'Gigot d\'agneau', defaultUnit: 'KG' },
  cotelette: { name: 'Côtelettes d\'agneau', defaultUnit: 'KG' },
  côtelette: { name: 'Côtelettes d\'agneau', defaultUnit: 'KG' },
  cotelettes: { name: 'Côtelettes d\'agneau', defaultUnit: 'KG' },
  côtelettes: { name: 'Côtelettes d\'agneau', defaultUnit: 'KG' },
  poulet: { name: 'Poulet entier', defaultUnit: 'UNIT' },
  poulets: { name: 'Poulet entier', defaultUnit: 'UNIT' },
  volaille: { name: 'Poulet entier', defaultUnit: 'UNIT' },
};

// Keywords indicating intent to order
const ORDER_INTENT_KEYWORDS = [
  'commander',
  'commande',
  'je veux',
  'je voudrais',
  'livrer',
  'livraison',
  'retirer',
  'retrait',
  'mettre de cote',
  'mettre de côté',
  'reserver',
  'réserver',
  'achat',
  'acheter',
  'prends',
  'prend',
  'svp',
  's\'il vous plait',
  's\'il vous plaît',
];

/**
 * Normalizes phone numbers to standard Senegal format (+221 7X XXX XX XX)
 */
export function normalizePhoneNumber(phone: string): string {
  // Strip non-digit characters except +
  let cleaned = phone.replace(/[^\d+]/g, '');
  
  if (cleaned.startsWith('00221')) {
    cleaned = '+' + cleaned.substring(2);
  }
  
  if (!cleaned.startsWith('+221')) {
    // If it's a 9-digit Senegalese number starting with 7
    if (cleaned.length === 9 && cleaned.startsWith('7')) {
      cleaned = '+221' + cleaned;
    } else if (cleaned.length === 8 && (cleaned.startsWith('33') || cleaned.startsWith('77') || cleaned.startsWith('78'))) {
      cleaned = '+221' + cleaned;
    }
  }
  
  return cleaned;
}

/**
 * Parses a single message to extract order intent and products
 */
export function parseWhatsAppMessage(text: string): ParseResult {
  const normalizedText = text.toLowerCase().trim();
  
  // 1. Check for general order intent
  const hasOrderIntent = ORDER_INTENT_KEYWORDS.some(keyword => 
    normalizedText.includes(keyword)
  ) || normalizedText.includes('kg') || normalizedText.includes('kilo');

  const items: ParsedItem[] = [];

  // 2. Regex for matching quantities and product keywords
  // Example matches: "2kg de filet", "1.5 kg cotelette", "3 poulets", "filet 1kg"
  const itemPatterns = [
    // Pattern 1: Number + Unit (optional) + Product (e.g., "2 kg filet", "3 poulets")
    /(\d+(?:[.,]\d+)?)\s*(kg|kilo|kilos|g|gramme|grammes|unit|unite|unité|unites|unités|poulet|poulets)?\s*(?:de\s+)?(filet|cotelette|côtelette|cote|côte|gigot|poulet|volaille|agneau|boeuf)/g,
    
    // Pattern 2: Product + Number + Unit (e.g., "filet 2kg", "poulet 3")
    /(filet|cotelette|côtelette|cote|côte|gigot|poulet|volaille|agneau|boeuf)\s*(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(kg|kilo|kilos|g|gramme|grammes|unit|unite|unité|unites|unités)?/g
  ];

  // Run first pattern
  let match;
  while ((match = itemPatterns[0].exec(normalizedText)) !== null) {
    const rawQty = match[1].replace(',', '.');
    const quantity = parseFloat(rawQty);
    const rawUnit = match[2] || '';
    const productKey = match[3];

    const dictEntry = PRODUCT_DICTIONARY[productKey];
    if (dictEntry && !isNaN(quantity)) {
      let unit: 'KG' | 'UNIT' = dictEntry.defaultUnit;
      if (rawUnit.includes('kg') || rawUnit.includes('kilo') || rawUnit.includes('g') || rawUnit.includes('gramme')) {
        unit = 'KG';
      } else if (rawUnit.includes('unit') || rawUnit.includes('poulet')) {
        unit = 'UNIT';
      }

      // Convert grams to kg
      let finalQty = quantity;
      if (rawUnit.startsWith('g') || rawUnit === 'gramme' || rawUnit === 'grammes') {
        finalQty = quantity / 1000;
        unit = 'KG';
      }

      items.push({
        productName: dictEntry.name,
        quantity: finalQty,
        unit
      });
    }
  }

  // If no items found with Pattern 1, try Pattern 2
  if (items.length === 0) {
    while ((match = itemPatterns[1].exec(normalizedText)) !== null) {
      const productKey = match[1];
      const rawQty = match[2].replace(',', '.');
      const quantity = parseFloat(rawQty);
      const rawUnit = match[3] || '';

      const dictEntry = PRODUCT_DICTIONARY[productKey];
      if (dictEntry && !isNaN(quantity)) {
        let unit: 'KG' | 'UNIT' = dictEntry.defaultUnit;
        if (rawUnit && (rawUnit.includes('kg') || rawUnit.includes('kilo') || rawUnit.includes('g') || rawUnit.includes('gramme'))) {
          unit = 'KG';
        } else if (rawUnit && rawUnit.includes('unit')) {
          unit = 'UNIT';
        }

        let finalQty = quantity;
        if (rawUnit && (rawUnit.startsWith('g') || rawUnit === 'gramme' || rawUnit === 'grammes')) {
          finalQty = quantity / 1000;
          unit = 'KG';
        }

        items.push({
          productName: dictEntry.name,
          quantity: finalQty,
          unit
        });
      }
    }
  }

  // Deduplicate items
  const uniqueItems: ParsedItem[] = [];
  const seenProducts = new Set<string>();
  for (const item of items) {
    const key = `${item.productName}-${item.unit}`;
    if (!seenProducts.has(key)) {
      seenProducts.add(key);
      uniqueItems.push(item);
    }
  }

  return {
    isOrderIntent: hasOrderIntent && uniqueItems.length > 0,
    items: uniqueItems
  };
}
