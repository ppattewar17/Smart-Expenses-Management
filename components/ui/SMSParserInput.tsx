// components/ui/SMSParserInput.tsx - Modular SMS Parser Component
// Extracted from Hack project and adapted for SmartMarketAnalysis

import React, { useState } from 'react';
import {
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  View,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '../themed-text';
import { ThemedView } from '../themed-view';
import { ParsedTransaction } from '../../types';
import { SMSParserService, SMSParseResult } from '../../services/smsParserService';

interface SMSParserInputProps {
  onTransactionParsed: (transaction: ParsedTransaction, privacyReport: string) => void;
  onParseError?: (error: string) => void;
  placeholder?: string;
  showPrivacyReport?: boolean;
  autoFocus?: boolean;
}

export default function SMSParserInput({ 
  onTransactionParsed, 
  onParseError,
  placeholder = "Paste your bank SMS here...",
  showPrivacyReport = true,
  autoFocus = false
}: SMSParserInputProps) {
  const [smsText, setSmsText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastParsedHash, setLastParsedHash] = useState<string>('');

  const handleParseSMS = async () => {
    if (!smsText.trim()) {
      Alert.alert('⚠️ Empty Input', 'Please paste your bank SMS message');
      return;
    }

    // Validate SMS format
    const validation = SMSParserService.validateSMSFormat(smsText);
    if (!validation.isValid) {
      Alert.alert('❌ Invalid SMS Format', validation.reason || 'Please check the SMS format');
      return;
    }

    // Check for duplicate SMS
    const smsHash = SMSParserService.createSMSHash(smsText);
    if (smsHash === lastParsedHash) {
      Alert.alert('⚠️ Duplicate SMS', 'This SMS has already been processed');
      return;
    }

    setIsLoading(true);
    
    try {
      const result: SMSParseResult = SMSParserService.parseTransaction(smsText);
      
      if (result.success && result.transaction) {
        setLastParsedHash(smsHash);
        onTransactionParsed(result.transaction, result.privacyReport);
        setSmsText('');
        
        // Show success message with privacy report
        if (showPrivacyReport) {
          Alert.alert(
            '✅ Transaction Parsed Successfully', 
            `Amount: ₹${result.transaction.amount}\n` +
            `Merchant: ${result.transaction.merchant}\n` +
            `Category: ${result.transaction.category}\n` +
            `Confidence: ${Math.round(result.transaction.confidence * 100)}%\n\n` +
            result.privacyReport,
            [{ text: 'Great!', style: 'default' }]
          );
        }
      } else {
        const errorMsg = result.error || 'Could not extract transaction details';
        Alert.alert('❌ Parsing Failed', errorMsg);
        if (onParseError) {
          onParseError(errorMsg);
        }
      }
    } catch (error) {
      console.error('Error parsing SMS:', error);
      const errorMsg = 'An error occurred while parsing the SMS. Please try again.';
      Alert.alert('❌ Error', errorMsg);
      if (onParseError) {
        onParseError(errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearSMS = () => {
    setSmsText('');
    setLastParsedHash('');
  };

  const handlePasteSMS = async () => {
    // This would integrate with clipboard API in a real implementation
    Alert.alert('📋 Paste SMS', 'Please paste your SMS manually in the text area');
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>📱 SMS Transaction Parser</ThemedText>
      <ThemedText style={styles.subtitle}>
        Paste your bank SMS to automatically extract transaction details
      </ThemedText>
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={smsText}
          onChangeText={setSmsText}
          placeholder={placeholder}
          placeholderTextColor="#999"
          multiline
          numberOfLines={4}
          autoFocus={autoFocus}
          editable={!isLoading}
        />
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.pasteButton]}
            onPress={handlePasteSMS}
            disabled={isLoading}
          >
            <Ionicons name="clipboard-outline" size={16} color="#007AFF" />
            <ThemedText style={styles.buttonText}>Paste</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.clearButton]}
            onPress={handleClearSMS}
            disabled={isLoading || !smsText.trim()}
          >
            <Ionicons name="close-outline" size={16} color="#FF3B30" />
            <ThemedText style={styles.buttonText}>Clear</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.parseButton, isLoading && styles.disabledButton]}
            onPress={handleParseSMS}
            disabled={isLoading || !smsText.trim()}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="analytics-outline" size={16} color="#FFFFFF" />
                <ThemedText style={[styles.buttonText, styles.parseButtonText]}>Parse</ThemedText>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.infoContainer}>
        <ThemedText style={styles.infoText}>
          🔐 Your SMS data is processed locally and sensitive information is automatically masked
        </ThemedText>
        <ThemedText style={styles.infoText}>
          ✅ Supports all major banks and UPI apps (SBI, HDFC, ICICI, PhonePe, Google Pay, etc.)
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    margin: 16,
    backgroundColor: '#F8F9FA',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#1C1C1E',
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D1D6',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    color: '#1C1C1E',
    textAlignVertical: 'top',
    minHeight: 100,
    marginBottom: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  pasteButton: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  clearButton: {
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  parseButton: {
    backgroundColor: '#007AFF',
    flex: 1,
    justifyContent: 'center',
  },
  disabledButton: {
    backgroundColor: '#C7C7CC',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  parseButtonText: {
    color: '#FFFFFF',
  },
  infoContainer: {
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#8E8E93',
    lineHeight: 16,
  },
});
