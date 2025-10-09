# SMS Parser Integration Guide

This guide explains how to integrate the SMS Parser feature from the Hack project into your SmartMarketAnalysis app.

## 📁 Files Added

The following files have been added to your SmartMarketAnalysis project:

```
services/
├── smsParserService.ts      # Core SMS parsing service
└── smsParserAPI.ts          # API wrapper for external integration

components/ui/
└── SMSParserInput.tsx       # React component for SMS input

examples/
└── smsParserExample.tsx     # Usage examples

types/
└── index.ts                 # Updated with privacy-safe fields
```

## 🚀 Quick Start

### 1. Basic Integration

```typescript
import { SMSParserService } from '../services/smsParserService';
import SMSParserInput from '../components/ui/SMSParserInput';

// In your component
const handleTransactionParsed = (transaction: ParsedTransaction, privacyReport: string) => {
  // Add to your existing transaction list
  console.log('Parsed transaction:', transaction);
  console.log('Privacy report:', privacyReport);
};

// In your JSX
<SMSParserInput
  onTransactionParsed={handleTransactionParsed}
  placeholder="Paste your bank SMS here..."
  showPrivacyReport={true}
/>
```

### 2. Programmatic Usage

```typescript
import { SMSParserService } from '../services/smsParserService';

const sms = "Rs.500 debited from A/c **1234 on 15-Jan-24 at SWIGGY BANGALORE";
const result = SMSParserService.parseTransaction(sms);

if (result.success && result.transaction) {
  console.log('Amount:', result.transaction.amount);
  console.log('Merchant:', result.transaction.merchant);
  console.log('Category:', result.transaction.category);
  console.log('Privacy Report:', result.privacyReport);
}
```

## 🔧 API Reference

### SMSParserService

#### `parseTransaction(sms: string): SMSParseResult`

Main parsing function that extracts transaction details from SMS.

**Parameters:**
- `sms` (string): The SMS message to parse

**Returns:**
```typescript
{
  success: boolean;
  transaction?: ParsedTransaction;
  privacyReport: string;
  error?: string;
}
```

#### `createSMSHash(sms: string): string`

Creates a hash for duplicate detection.

#### `createMaskedSMSPattern(sms: string): string`

Creates a privacy-safe version of the SMS.

#### `detectSensitiveInfo(sms: string): PrivacyReport`

Detects sensitive information in the SMS.

#### `validateSMSFormat(sms: string): { isValid: boolean; reason?: string }`

Validates if the SMS format is parseable.

### SMSParserAPI

#### `parseSMS(request: SMSParseRequest): Promise<APIResponse<SMSParseResponse>>`

API endpoint for SMS parsing.

#### `parseBatchSMS(smsList: string[]): Promise<APIResponse<SMSParseResponse[]>>`

Batch processing of multiple SMS messages.

## 🔐 Privacy Features

The SMS Parser includes comprehensive privacy protection:

- **Account Number Masking**: `A/c **1234` → `A/c XXXX1234`
- **Card Number Masking**: `*1234` → `*XXXX`
- **Reference Number Masking**: `REF:123456` → `REF:XXXX`
- **UPI ID Masking**: `user@bank` → `user@bank`
- **Local Processing**: All parsing happens locally, no data sent to external servers

## 🏦 Supported Banks & Services

### Banks
- SBI (State Bank of India)
- HDFC Bank
- ICICI Bank
- Axis Bank
- Kotak Mahindra Bank
- Punjab National Bank (PNB)
- Bank of India
- Canara Bank

### UPI Apps
- PhonePe
- Google Pay
- Paytm
- Amazon Pay

### Categories
- Food & Dining
- Transportation
- Shopping
- ATM/Cash
- Others

## 📱 Integration Examples

### Example 1: Add to Existing Screen

```typescript
import SMSParserInput from '../components/ui/SMSParserInput';

export default function YourScreen() {
  const handleTransactionParsed = (transaction: ParsedTransaction, privacyReport: string) => {
    // Integrate with your existing transaction handling
    addTransaction(transaction);
    showNotification(`Transaction added: ₹${transaction.amount}`);
  };

  return (
    <View>
      {/* Your existing content */}
      
      <SMSParserInput
        onTransactionParsed={handleTransactionParsed}
        placeholder="Paste bank SMS for analysis..."
      />
      
      {/* Rest of your content */}
    </View>
  );
}
```

### Example 2: Integration with Existing Services

```typescript
import { SMSParserService } from '../services/smsParserService';
import { SmartCategorizationEngine } from '../services/categorizationEngine';

const handleTransactionParsed = async (transaction: ParsedTransaction) => {
  // Save to your existing storage
  await saveTransaction(transaction);
  
  // Update categorization engine
  await SmartCategorizationEngine.detectTransactionPattern(
    transaction.merchant,
    transaction.amount,
    transaction.category,
    transaction.timestamp || new Date()
  );
  
  // Trigger market analysis if needed
  if (transaction.amount > 1000) {
    await triggerMarketAnalysis(transaction);
  }
};
```

### Example 3: Batch Processing

```typescript
import { SMSParserAPI } from '../services/smsParserAPI';

const processMultipleSMS = async (smsList: string[]) => {
  const result = await SMSParserAPI.parseBatchSMS(smsList);
  
  if (result.success && result.data) {
    result.data.forEach(parsedSMS => {
      console.log('Parsed:', parsedSMS.transaction);
    });
  }
};
```

## 🧪 Testing

### Test SMS Examples

```typescript
const testSMS = [
  "Rs.500 debited from A/c **1234 on 15-Jan-24 at SWIGGY BANGALORE. Avl Bal: Rs.15,000.00",
  "INR 1,200 credited to A/c **5678 on 16-Jan-24 from GOOGLE PAY. Avl Bal: Rs.25,000.00",
  "Rs.2,000 withdrawn from ATM at SBI BRANCH on 17-Jan-24. Avl Bal: Rs.13,000.00",
  "Rs.150 debited from A/c **9999 on 18-Jan-24 at UBER INDIA. Avl Bal: Rs.12,850.00"
];

// Test each SMS
testSMS.forEach(sms => {
  const result = SMSParserService.parseTransaction(sms);
  console.log('Result:', result);
});
```

## 🔄 Migration Notes

### What Was Migrated

1. **Core Parser Logic**: Complete SMS parsing functionality
2. **Privacy Protection**: All data masking and protection features
3. **Smart Categorization**: Enhanced categorization with learning
4. **Type Definitions**: Updated interfaces for privacy-safe transactions
5. **React Component**: Ready-to-use SMS input component

### What Was NOT Migrated

1. **Python/ML Backend**: No Python components found in Hack project
2. **Firebase Integration**: Uses existing SmartMarketAnalysis Firebase setup
3. **UI Styling**: Adapted to match SmartMarketAnalysis theme

### Dependencies

The SMS Parser uses only existing dependencies in your SmartMarketAnalysis project:
- React Native
- TypeScript
- Expo (for icons)
- No additional packages required

## 🚨 Important Notes

1. **No External Dependencies**: The parser works entirely locally
2. **Privacy First**: All sensitive data is automatically masked
3. **Modular Design**: Can be used independently without affecting other features
4. **Type Safe**: Full TypeScript support with proper interfaces
5. **Error Handling**: Comprehensive error handling and validation

## 🆘 Troubleshooting

### Common Issues

1. **SMS Not Parsing**: Check if SMS contains amount and transaction type
2. **Low Confidence**: SMS format might be unusual, check patterns
3. **Privacy Warnings**: Normal behavior, indicates data protection is working

### Debug Mode

```typescript
// Enable debug logging
const result = SMSParserService.parseTransaction(sms);
console.log('Debug info:', {
  originalSMS: sms,
  maskedSMS: result.transaction?.rawSMS,
  confidence: result.transaction?.confidence,
  privacyReport: result.privacyReport
});
```

## 📞 Support

For issues or questions about the SMS Parser integration:

1. Check the examples in `examples/smsParserExample.tsx`
2. Review the API documentation above
3. Test with the provided sample SMS messages
4. Ensure your SMS format matches supported patterns

The SMS Parser is now fully integrated and ready to use in your SmartMarketAnalysis app! 🎉
