// components/ui/SMSParserDemo.tsx - Demo component for testing SMS Parser
// Add this to any screen in your SmartMarketAnalysis app to test the SMS Parser

import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ParsedTransaction } from '../../types';
import { ThemedText } from '../themed-text';
import { ThemedView } from '../themed-view';
import SMSParserInput from './SMSParserInput';

interface SMSParserDemoProps {
  onClose?: () => void;
}

export default function SMSParserDemo({ onClose }: SMSParserDemoProps) {
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [showDemo, setShowDemo] = useState(false);

  const handleTransactionParsed = (transaction: ParsedTransaction, privacyReport: string) => {
    setTransactions(prev => [transaction, ...prev]);
    console.log('Demo: Transaction parsed successfully!');
    console.log('Transaction:', transaction);
    console.log('Privacy Report:', privacyReport);
  };

  const handleParseError = (error: string) => {
    console.error('Demo: SMS parsing error:', error);
  };

  const clearTransactions = () => {
    setTransactions([]);
  };

  const testWithSampleSMS = () => {
    // This would trigger the parser with a sample SMS
    const sampleSMS = "Rs.500 debited from A/c **1234 on 15-Jan-24 at SWIGGY BANGALORE. Avl Bal: Rs.15,000.00";
    // You can copy this to clipboard or show it to the user
    console.log('Sample SMS for testing:', sampleSMS);
  };

  if (!showDemo) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.title}>🧪 SMS Parser Demo</ThemedText>
        <ThemedText style={styles.description}>
          Test the SMS Parser feature that was migrated from your Hack project.
        </ThemedText>
        
        <TouchableOpacity style={styles.startButton} onPress={() => setShowDemo(true)}>
          <ThemedText style={styles.startButtonText}>Start Demo</ThemedText>
        </TouchableOpacity>
        
        {onClose && (
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <ThemedText style={styles.closeButtonText}>Close</ThemedText>
          </TouchableOpacity>
        )}
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>📱 SMS Parser Demo</ThemedText>
        <TouchableOpacity style={styles.closeButton} onPress={() => setShowDemo(false)}>
          <ThemedText style={styles.closeButtonText}>Back</ThemedText>
        </TouchableOpacity>
      </View>

      <ThemedText style={styles.description}>
        Paste your bank SMS below to see the parser in action. The parser will extract:
        • Transaction amount
        • Merchant name
        • Transaction type (debit/credit)
        • Category (Food, Transport, Shopping, etc.)
        • Payment method (UPI, Card, Bank, etc.)
      </ThemedText>

      <SMSParserInput
        onTransactionParsed={handleTransactionParsed}
        onParseError={handleParseError}
        placeholder="Paste your bank SMS here to test the parser..."
        showPrivacyReport={true}
      />

      <View style={styles.controls}>
        <TouchableOpacity style={styles.testButton} onPress={testWithSampleSMS}>
          <ThemedText style={styles.testButtonText}>📋 Show Sample SMS</ThemedText>
        </TouchableOpacity>
        
        {transactions.length > 0 && (
          <TouchableOpacity style={styles.clearButton} onPress={clearTransactions}>
            <ThemedText style={styles.clearButtonText}>🗑️ Clear Results</ThemedText>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.resultsSection}>
        <ThemedText style={styles.resultsTitle}>
          Parsed Transactions ({transactions.length})
        </ThemedText>
        
        {transactions.length === 0 ? (
          <ThemedText style={styles.noResults}>
            No transactions parsed yet. Try pasting a bank SMS above!
          </ThemedText>
        ) : (
          transactions.map((txn, index) => (
            <View key={index} style={styles.transactionCard}>
              <View style={styles.transactionHeader}>
                <ThemedText style={styles.merchantName}>{txn.merchant}</ThemedText>
                <ThemedText style={[
                  styles.amount,
                  { color: txn.type === 'debit' ? '#FF3B30' : '#34C759' }
                ]}>
                  {txn.type === 'debit' ? '-' : '+'}₹{txn.amount}
                </ThemedText>
              </View>
              
              <View style={styles.transactionDetails}>
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Category:</ThemedText>
                  <ThemedText style={styles.detailValue}>{txn.category}</ThemedText>
                </View>
                
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Method:</ThemedText>
                  <ThemedText style={styles.detailValue}>{txn.paymentMethod}</ThemedText>
                </View>
                
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Date:</ThemedText>
                  <ThemedText style={styles.detailValue}>{txn.date}</ThemedText>
                </View>
                
                <View style={styles.detailRow}>
                  <ThemedText style={styles.detailLabel}>Confidence:</ThemedText>
                  <ThemedText style={styles.detailValue}>
                    {Math.round(txn.confidence * 100)}%
                  </ThemedText>
                </View>
              </View>
              
              {txn.smsHash && (
                <ThemedText style={styles.hashText}>
                  Hash: {txn.smsHash}
                </ThemedText>
              )}
            </View>
          ))
        )}
      </View>

      <View style={styles.infoSection}>
        <ThemedText style={styles.infoTitle}>🔐 Privacy Features</ThemedText>
        <ThemedText style={styles.infoText}>
          • Account numbers are automatically masked
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • Card numbers are protected
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • Reference numbers are hidden
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • All processing happens locally
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  description: {
    fontSize: 14,
    color: '#8E8E93',
    lineHeight: 20,
    marginBottom: 20,
  },
  startButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#F2F2F7',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  testButton: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  clearButton: {
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  clearButtonText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '500',
  },
  resultsSection: {
    marginBottom: 20,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  noResults: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    fontStyle: 'italic',
    padding: 20,
  },
  transactionCard: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  merchantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    flex: 1,
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  transactionDetails: {
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 14,
    color: '#8E8E93',
  },
  detailValue: {
    fontSize: 14,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  hashText: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 8,
    fontFamily: 'monospace',
  },
  infoSection: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#1C1C1E',
    marginBottom: 4,
  },
});
