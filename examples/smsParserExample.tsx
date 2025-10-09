// examples/smsParserExample.tsx - Example usage of SMS Parser in SmartMarketAnalysis
// This file demonstrates how to integrate the SMS Parser into your existing app

import React, { useState } from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import SMSParserInput from '../components/ui/SMSParserInput';
import { SMSParserService, SMSParserAPI } from '../services/smsParserService';
import { ParsedTransaction } from '../types';

// Example 1: Basic SMS Parser Integration
export function BasicSMSParserExample() {
  const [parsedTransactions, setParsedTransactions] = useState<ParsedTransaction[]>([]);

  const handleTransactionParsed = (transaction: ParsedTransaction, privacyReport: string) => {
    // Add to your existing transaction list
    setParsedTransactions(prev => [transaction, ...prev]);
    
    // You can also save to your existing storage service
    // await saveTransaction(transaction);
    
    console.log('Transaction parsed:', transaction);
    console.log('Privacy report:', privacyReport);
  };

  const handleParseError = (error: string) => {
    console.error('SMS parsing error:', error);
    // Handle error in your app
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>SMS Parser Integration</ThemedText>
      
      <SMSParserInput
        onTransactionParsed={handleTransactionParsed}
        onParseError={handleParseError}
        placeholder="Paste your bank SMS here..."
        showPrivacyReport={true}
      />
      
      <ThemedText style={styles.subtitle}>
        Parsed Transactions: {parsedTransactions.length}
      </ThemedText>
    </ThemedView>
  );
}

// Example 2: Programmatic SMS Parsing
export function ProgrammaticParsingExample() {
  const [result, setResult] = useState<any>(null);

  const testSMSParsing = async () => {
    // Example SMS messages
    const testSMS = [
      "Rs.500 debited from A/c **1234 on 15-Jan-24 at SWIGGY BANGALORE. Avl Bal: Rs.15,000.00",
      "INR 1,200 credited to A/c **5678 on 16-Jan-24 from GOOGLE PAY. Avl Bal: Rs.25,000.00",
      "Rs.2,000 withdrawn from ATM at SBI BRANCH on 17-Jan-24. Avl Bal: Rs.13,000.00"
    ];

    for (const sms of testSMS) {
      const parseResult = SMSParserService.parseTransaction(sms);
      console.log('Parsed result:', parseResult);
      
      if (parseResult.success) {
        setResult(parseResult);
      }
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>Programmatic Parsing</ThemedText>
      <ThemedText onPress={testSMSParsing} style={styles.button}>
        Test SMS Parsing
      </ThemedText>
      
      {result && (
        <View style={styles.resultContainer}>
          <ThemedText style={styles.resultText}>
            Amount: ₹{result.transaction?.amount}
          </ThemedText>
          <ThemedText style={styles.resultText}>
            Merchant: {result.transaction?.merchant}
          </ThemedText>
          <ThemedText style={styles.resultText}>
            Category: {result.transaction?.category}
          </ThemedText>
        </View>
      )}
    </ThemedView>
  );
}

// Example 3: API Integration
export function APIIntegrationExample() {
  const [apiResult, setApiResult] = useState<any>(null);

  const testAPI = async () => {
    const testSMS = "Rs.500 debited from A/c **1234 on 15-Jan-24 at SWIGGY BANGALORE";
    
    try {
      const result = await SMSParserAPI.parseSMS({ 
        sms: testSMS,
        includePrivacyReport: true 
      });
      
      setApiResult(result);
      console.log('API result:', result);
    } catch (error) {
      console.error('API error:', error);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>API Integration</ThemedText>
      <ThemedText onPress={testAPI} style={styles.button}>
        Test API
      </ThemedText>
      
      {apiResult && (
        <View style={styles.resultContainer}>
          <ThemedText style={styles.resultText}>
            Success: {apiResult.success ? 'Yes' : 'No'}
          </ThemedText>
          {apiResult.data && (
            <>
              <ThemedText style={styles.resultText}>
                Amount: ₹{apiResult.data.transaction.amount}
              </ThemedText>
              <ThemedText style={styles.resultText}>
                Bank: {apiResult.data.bankCode || 'Unknown'}
              </ThemedText>
            </>
          )}
        </View>
      )}
    </ThemedView>
  );
}

// Example 4: Integration with existing SmartMarketAnalysis features
export function SmartMarketIntegrationExample() {
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);

  const handleTransactionParsed = async (transaction: ParsedTransaction, privacyReport: string) => {
    // Add to local state
    setTransactions(prev => [transaction, ...prev]);
    
    // You can integrate with your existing services:
    
    // 1. Save to Firebase (if you have firebaseService)
    // await firebaseService.saveTransaction(transaction);
    
    // 2. Update categorization engine
    // await SmartCategorizationEngine.detectTransactionPattern(
    //   transaction.merchant,
    //   transaction.amount,
    //   transaction.category,
    //   transaction.timestamp || new Date()
    // );
    
    // 3. Trigger market analysis (if applicable)
    // await triggerMarketAnalysis(transaction);
    
    // 4. Update charts/analytics
    // updateCharts(transaction);
    
    console.log('Transaction integrated:', transaction);
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedText style={styles.title}>SmartMarket Analysis Integration</ThemedText>
      
      <SMSParserInput
        onTransactionParsed={handleTransactionParsed}
        placeholder="Paste bank SMS for market analysis..."
      />
      
      <ThemedText style={styles.subtitle}>
        Total Transactions: {transactions.length}
      </ThemedText>
      
      {transactions.map((txn, index) => (
        <View key={index} style={styles.transactionItem}>
          <ThemedText style={styles.merchantText}>{txn.merchant}</ThemedText>
          <ThemedText style={styles.amountText}>₹{txn.amount}</ThemedText>
          <ThemedText style={styles.categoryText}>{txn.category}</ThemedText>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1C1C1E',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 8,
    color: '#8E8E93',
  },
  button: {
    backgroundColor: '#007AFF',
    color: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    textAlign: 'center',
    marginBottom: 16,
  },
  resultContainer: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  resultText: {
    fontSize: 14,
    marginBottom: 4,
    color: '#1C1C1E',
  },
  transactionItem: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchantText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1C1C1E',
    flex: 1,
  },
  amountText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
    marginHorizontal: 8,
  },
  categoryText: {
    fontSize: 12,
    color: '#8E8E93',
  },
});
