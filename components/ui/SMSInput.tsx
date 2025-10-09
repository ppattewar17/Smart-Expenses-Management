// components/ui/SMSInput.tsx - Add smart categorization
import React, { useState } from 'react';
import {
    Alert,
    StyleSheet,
    TextInput,
    TouchableOpacity
} from 'react-native';
import { SmartCategorizationEngine } from '../../services/categorizationEngine';
import { CategoryType, ParsedTransaction, PaymentMethodType, TransactionType } from '../../types';
import { ThemedText } from '../themed-text';
import { ThemedView } from '../themed-view';

interface SMSInputProps {
  onTransactionParsed: (transaction: ParsedTransaction & { 
    smartCategory?: CategoryType; 
    confidence?: number; 
    reason?: string 
  }) => void;
}

export default function SMSInput({ onTransactionParsed }: SMSInputProps) {
  const [smsText, setSmsText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const parseTransaction = async (text: string): Promise<(ParsedTransaction & { 
    smartCategory?: CategoryType; 
    confidence?: number; 
    reason?: string 
  }) | null> => {
    try {
      // Enhanced patterns for better parsing
      const patterns = {
        amount: /(?:Rs\.?|INR)\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i,
        type: /(debited|credited|debit|credit|paid|received|sent|transferred)/i,
        merchant: /(?:at|to|from)\s+([A-Za-z0-9\s\-&.]+?)(?:\s+on|\s+UPI|\s+\*|\s+REF|\s+TXN)/i,
        date: /(\d{1,2}[-\/]\w{3}[-\/]\d{2,4}|\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i,
        upi: /UPI/i,
        card: /\*\d{4}/i
      };

      const amountMatch = text.match(patterns.amount);
      const typeMatch = text.match(patterns.type);
      const merchantMatch = text.match(patterns.merchant);
      const dateMatch = text.match(patterns.date);
      const isUPI = patterns.upi.test(text);
      const isCard = patterns.card.test(text);

      const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;
      const type: TransactionType = typeMatch ? 
        (typeMatch[1].toLowerCase().includes('debit') || 
         typeMatch[1].toLowerCase().includes('paid') || 
         typeMatch[1].toLowerCase().includes('sent') ? 'debit' : 'credit')
        : 'debit';
      
      const merchant = merchantMatch ? 
        merchantMatch[1].trim().replace(/\s+/g, ' ') : 'Unknown Merchant';

      let paymentMethod: PaymentMethodType = 'Bank';
      if (isUPI) paymentMethod = 'UPI';
      else if (isCard) paymentMethod = 'Card';

      // 🧠 USE SMART CATEGORIZATION ENGINE
      const smartCategorization = await SmartCategorizationEngine.categorizeTransaction(
        merchant,
        amount,
        text,
        'demo-user-123' // Replace with actual user ID
      );

      // Learn transaction pattern for future use
      await SmartCategorizationEngine.detectTransactionPattern(
        merchant,
        amount,
        smartCategorization.category,
        new Date()
      );

      return {
        amount,
        type,
        merchant,
        category: smartCategorization.category, // Use smart category
        date: dateMatch ? dateMatch[1] : new Date().toLocaleDateString('en-IN'),
        paymentMethod,
        rawSMS: text,
        confidence: (amountMatch && typeMatch && merchantMatch) ? 0.95 : 0.7,
        timestamp: new Date(),
        // Add smart categorization info
        smartCategory: smartCategorization.category,
        reason: smartCategorization.reason
      };
    } catch (error) {
      console.error('Error parsing SMS:', error);
      return null;
    }
  };

  const handleParseSMS = async () => {
    if (!smsText.trim()) {
      Alert.alert('⚠️ Empty Input', 'Please paste your bank SMS message');
      return;
    }

    setIsLoading(true);
    
    try {
      const parsed = await parseTransaction(smsText);
      
      if (parsed && parsed.amount > 0) {
        onTransactionParsed(parsed);
        setSmsText('');
        
        // Show smart categorization result
        Alert.alert(
          '🧠 Smart Categorization', 
          `Transaction: ₹${parsed.amount}\n` +
          `Merchant: ${parsed.merchant}\n` +
          `Category: ${parsed.category}\n` +
          `Reason: ${parsed.reason}\n` +
          `Confidence: ${Math.round(parsed.confidence! * 100)}%`,
          [{ text: 'Great!', style: 'default' }]
        );
      } else {
        Alert.alert(
          '❌ Parsing Failed', 
          'Could not extract transaction details. Please check the SMS format or try a different message.',
          [{ text: 'Try Again', style: 'default' }]
        );
      }
    } catch (error) {
      console.error('Error parsing SMS:', error);
      Alert.alert(
        '❌ Error', 
        'An error occurred while parsing the SMS. Please try again.',
        [{ text: 'OK', style: 'default' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">🧠 Smart SMS Parser</ThemedText>
      <ThemedText type="default" style={styles.subtitle}>
        Paste your bank/UPI SMS below for intelligent categorization:
      </ThemedText>
      
      <TextInput
        style={styles.textInput}
        multiline
        numberOfLines={5}
        placeholder="Example: Rs.450 debited from A/c XX1234 on 09-Oct-25 at SWIGGY BANGALORE UPI Ref 123456789"
        value={smsText}
        onChangeText={setSmsText}
        textAlignVertical="top"
        placeholderTextColor="#999"
      />
      
      <TouchableOpacity 
        style={[styles.parseButton, isLoading && styles.disabledButton]} 
        onPress={handleParseSMS}
        disabled={isLoading}
      >
        <ThemedText type="defaultSemiBold" style={styles.buttonText}>
          {isLoading ? '🧠 Analyzing...' : '🚀 Smart Parse'}
        </ThemedText>
      </TouchableOpacity>

      <ThemedText type="default" style={styles.hint}>
        💡 Our AI learns from your spending patterns for better categorization!
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    margin: 15,
    borderRadius: 15,
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 15,
    marginTop: 5,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 15,
    height: 120,
    fontSize: 14,
    marginBottom: 15,
    color: '#000',
    backgroundColor: '#FAFAFA',
    textAlignVertical: 'top',
  },
  parseButton: {
    backgroundColor: '#667eea',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  disabledButton: {
    backgroundColor: '#CCCCCC',
    elevation: 0,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});
