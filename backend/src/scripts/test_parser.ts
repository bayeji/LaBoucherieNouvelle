// WhatsApp Parser Unit Test Validation
import { parseWhatsAppMessage } from '../modules/whatsapp/parser';

const TEST_CASES = [
  {
    input: "Bonjour, je voudrais commander 2kg de filet de boeuf s'il vous plaît.",
    expected: [{ productName: "Filet de bœuf", quantity: 2, unit: "KG" }]
  },
  {
    input: "Bonjour, je veux 3 poulets et 1.5 kg de cotelette d'agneau pour retrait demain.",
    expected: [
      { productName: "Poulet entier", quantity: 3, unit: "UNIT" },
      { productName: "Côtelettes d'agneau", quantity: 1.5, unit: "KG" }
    ]
  },
  {
    input: "Je prends 1 kg de cote de boeuf",
    expected: [{ productName: "Côte de bœuf", quantity: 1, unit: "KG" }]
  },
  {
    input: "filet 2.5 kg s'il vous plait",
    expected: [{ productName: "Filet de bœuf", quantity: 2.5, unit: "KG" }]
  },
  {
    input: "Je souhaite réserver 500g de cotelettes d'agneau",
    expected: [{ productName: "Côtelettes d'agneau", quantity: 0.5, unit: "KG" }]
  }
];

function runTests() {
  console.log("=== Running WhatsApp Parser Tests ===");
  let passedCount = 0;

  TEST_CASES.forEach((tc, idx) => {
    const result = parseWhatsAppMessage(tc.input);
    
    console.log(`\nTest #${idx + 1}`);
    console.log(`Input: "${tc.input}"`);
    console.log(`Intent Detected: ${result.isOrderIntent ? 'YES' : 'NO'}`);
    console.log(`Parsed Items:`, JSON.stringify(result.items, null, 2));

    // Simple validation match
    let match = true;
    if (result.items.length !== tc.expected.length) {
      match = false;
    } else {
      for (let i = 0; i < tc.expected.length; i++) {
        const item = result.items[i];
        const exp = tc.expected[i];
        if (item.productName !== exp.productName || item.quantity !== exp.quantity || item.unit !== exp.unit) {
          match = false;
          break;
        }
      }
    }

    if (match) {
      console.log("Status: ✅ PASSED");
      passedCount++;
    } else {
      console.log("Status: ❌ FAILED (Mismatch with expected output)");
    }
  });

  console.log(`\nResult: ${passedCount}/${TEST_CASES.length} tests passed.`);
  process.exit(passedCount === TEST_CASES.length ? 0 : 1);
}

runTests();
