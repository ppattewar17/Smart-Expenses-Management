# Quick Integration Example

Here's how to quickly add the SMS Parser to your existing SmartMarketAnalysis app:

## 1. Add to any existing screen

```typescript
// In your existing screen file (e.g., app/(tabs)/index.tsx)
import SMSParserDemo from '../../components/ui/SMSParserDemo';

export default function HomeScreen() {
  const [showSMSParser, setShowSMSParser] = useState(false);

  return (
    <View style={{ flex: 1 }}>
      {/* Your existing content */}
      
      {/* Add a button to test SMS Parser */}
      <TouchableOpacity 
        style={{ backgroundColor: '#007AFF', padding: 12, margin: 16, borderRadius: 8 }}
        onPress={() => setShowSMSParser(true)}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>
          🧪 Test SMS Parser
        </Text>
      </TouchableOpacity>

      {/* SMS Parser Demo Modal */}
      {showSMSParser && (
        <Modal visible={showSMSParser} animationType="slide">
          <SMSParserDemo onClose={() => setShowSMSParser(false)} />
        </Modal>
      )}
    </View>
  );
}
```

## 2. Or integrate directly into your transaction flow

```typescript
// In your transaction management screen
import SMSParserInput from '../components/ui/SMSParserInput';

export default function TransactionsScreen() {
  const handleTransactionParsed = (transaction: ParsedTransaction, privacyReport: string) => {
    // Add to your existing transaction list
    addTransaction(transaction);
    
    // Show success message
    Alert.alert('Success', `Transaction added: ₹${transaction.amount}`);
  };

  return (
    <ScrollView>
      {/* Your existing transaction list */}
      
      {/* Add SMS Parser */}
      <SMSParserInput
        onTransactionParsed={handleTransactionParsed}
        placeholder="Paste bank SMS to add transaction..."
      />
    </ScrollView>
  );
}
```

## 3. Test with sample SMS

Try pasting this sample SMS to test the parser:

```
Rs.500 debited from A/c **1234 on 15-Jan-24 at SWIGGY BANGALORE. Avl Bal: Rs.15,000.00
```

The parser should extract:
- Amount: ₹500
- Merchant: SWIGGY BANGALORE
- Type: debit
- Category: Food
- Payment Method: Bank

## 4. Check the console

Open your development console to see detailed parsing information and privacy reports.

That's it! The SMS Parser is now integrated into your SmartMarketAnalysis app. 🎉
