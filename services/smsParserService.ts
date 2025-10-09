// services/smsParserService.ts - Modular SMS Parser Service
// Extracted from Hack project and adapted for SmartMarketAnalysis

import { ParsedTransaction, CategoryType, PaymentMethodType, TransactionType } from '../types';

export interface SMSParseResult {
  success: boolean;
  transaction?: ParsedTransaction;
  privacyReport: string;
  error?: string;
}

export interface PrivacyReport {
  hasAccountNumber: boolean;
  hasCardNumber: boolean;
  hasReference: boolean;
  hasUPI: boolean;
  maskedPattern: string;
}

export class SMSParserService {
  
  // 🔐 Create hash of SMS for duplicate detection
  static createSMSHash(sms: string): string {
    let hash = 0;
    const cleanSMS = sms.trim().toLowerCase();
    for (let i = 0; i < cleanSMS.length; i++) {
      const char = cleanSMS.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36).substr(0, 12);
  }

  // 🔐 Create masked SMS pattern for privacy protection
  static createMaskedSMSPattern(sms: string): string {
    let masked = sms;
    
    // Mask account numbers (keep only last 4 digits)
    masked = masked.replace(/A\/c\s*\w*(\d{4,})/gi, (match, digits) => {
      const lastFour = digits.slice(-4);
      return `A/c XXXX${lastFour}`;
    });
    
    // Mask card numbers
    masked = masked.replace(/\*(\d{4})/g, '*XXXX');
    masked = masked.replace(/\b\d{4}\s*\d{4}\s*\d{4}\s*(\d{4})\b/g, 'XXXX-XXXX-XXXX-$1');
    
    // Mask reference numbers
    masked = masked.replace(/REF\s*:?\s*(\w*\d+)/gi, 'REF:XXXX');
    masked = masked.replace(/UTR\s*:?\s*(\w*\d+)/gi, 'UTR:XXXX');
    masked = masked.replace(/TXN\s*:?\s*(\w*\d+)/gi, 'TXN:XXXX');
    masked = masked.replace(/Transaction\s*ID\s*:?\s*(\w*\d+)/gi, 'Transaction ID:XXXX');
    
    // Mask long numbers
    masked = masked.replace(/\b\d{8,}\b/g, (match) => {
      if (match.length > 10) return 'XXXX****XXXX';
      return 'XXXXXXXX';
    });
    
    // Mask UPI IDs
    masked = masked.replace(/\b[\w.]+@[\w.]+/g, 'user@bank');
    
    return masked;
  }

  // 🔐 Detect sensitive information in SMS
  static detectSensitiveInfo(sms: string): PrivacyReport {
    const hasAccountNumber = /A\/c\s*\w*\d{4,}/i.test(sms);
    const hasCardNumber = /\*\d{4}|\b\d{4}\s*\d{4}\s*\d{4}\s*\d{4}\b/.test(sms);
    const hasReference = /REF|UTR|TXN\s*:?\s*\w*\d+/i.test(sms);
    const hasUPI = /\b[\w.]+@[\w.]+/.test(sms);
    
    return {
      hasAccountNumber,
      hasCardNumber,
      hasReference,
      hasUPI,
      maskedPattern: this.createMaskedSMSPattern(sms)
    };
  }

  // 🔐 Generate privacy report
  static generatePrivacyReport(originalSMS: string, maskedPattern: string): string {
    const sensitive = this.detectSensitiveInfo(originalSMS);
    const protections = [];
    
    if (sensitive.hasAccountNumber) protections.push('Account numbers');
    if (sensitive.hasCardNumber) protections.push('Card numbers');
    if (sensitive.hasReference) protections.push('Reference numbers');
    if (sensitive.hasUPI) protections.push('UPI IDs');
    
    return protections.length > 0 
      ? `🔐 Protected: ${protections.join(', ')} were masked`
      : '🔐 No sensitive patterns detected';
  }

  // Main parsing function - Simple API for SmartMarketAnalysis
  static parseTransaction(sms: string): SMSParseResult {
    try {
      // Create privacy-safe versions
      const maskedSMS = this.createMaskedSMSPattern(sms);
      const privacyReport = this.generatePrivacyReport(sms, maskedSMS);
      
      // Parse essential data
      const amount = this.extractAmount(sms);
      const type = this.extractType(sms);
      const merchant = this.extractMerchant(sms);
      const date = this.extractDate(sms);
      const paymentMethod = this.extractPaymentMethod(sms);
      
      if (!amount || !type || !merchant) {
        return {
          success: false,
          error: 'Could not extract essential transaction data',
          privacyReport
        };
      }
      
      // Smart categorization
      const category = this.categorizeTransaction(merchant, amount);
      
      const transaction: ParsedTransaction = {
        amount,
        type,
        merchant,
        category,
        date: date || new Date().toLocaleDateString('en-IN'),
        paymentMethod: paymentMethod || 'Bank',
        rawSMS: maskedSMS,
        confidence: this.calculateConfidence(sms, amount, type, merchant),
        timestamp: new Date(),
        smsHash: this.createSMSHash(sms),
        smsPattern: maskedSMS
      };
      
      return {
        success: true,
        transaction,
        privacyReport
      };
      
    } catch (error) {
      return {
        success: false,
        error: `Parsing failed: ${error}`,
        privacyReport: '🔐 SMS not processed due to error'
      };
    }
  }
  
  // Extract amount from SMS
  private static extractAmount(sms: string): number | null {
    const patterns = [
      /Rs\.?\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i,
      /INR\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i,
      /₹\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i
    ];
    
    for (const pattern of patterns) {
      const match = sms.match(pattern);
      if (match) {
        return parseFloat(match[1].replace(/,/g, ''));
      }
    }
    return null;
  }
  
  // Extract transaction type
  private static extractType(sms: string): TransactionType | null {
    const debitPatterns = /debited|debit|paid|spent|withdrawn|purchase|sent/i;
    const creditPatterns = /credited|credit|received|deposited|refund|added/i;
    
    if (debitPatterns.test(sms)) return 'debit';
    if (creditPatterns.test(sms)) return 'credit';
    
    return null;
  }
  
  // Extract merchant name
  private static extractMerchant(sms: string): string | null {
    const patterns = [
      /(?:at|to|from)\s+([A-Za-z0-9\s\-&.]+?)(?:\s+on|\s+UPI|\s+\*|\s+REF|\s+TXN|\s+dated)/i,
      /(?:to|from)\s+([A-Za-z0-9\s\-&.]+?)(?:\s+via|\s+using|\s+through)/i,
      /at\s+([A-Za-z0-9\s\-&.]+?)(?:\s+on|\s+dated|\s+\*)/i
    ];
    
    for (const pattern of patterns) {
      const match = sms.match(pattern);
      if (match && match[1].trim().length > 2) {
        return match[1].trim().replace(/\s+/g, ' ').substring(0, 50);
      }
    }
    
    if (/ATM|CASH/i.test(sms)) return 'ATM Withdrawal';
    if (/transfer|NEFT|RTGS|IMPS/i.test(sms)) return 'Bank Transfer';
    
    return 'Unknown Merchant';
  }
  
  // Extract date
  private static extractDate(sms: string): string | null {
    const patterns = [
      /(\d{1,2}[-\/]\w{3}[-\/]\d{2,4})/i,
      /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i,
      /on\s+(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/i
    ];
    
    for (const pattern of patterns) {
      const match = sms.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  }
  
  // Extract payment method
  private static extractPaymentMethod(sms: string): PaymentMethodType | null {
    if (/UPI|unified payments|PhonePe|Google Pay|GPay|Paytm|Amazon Pay/i.test(sms)) return 'UPI';
    if (/card|visa|master|rupay/i.test(sms)) return 'Card';
    if (/ATM|cash/i.test(sms)) return 'Cash';
    return 'Bank';
  }
  
  // Smart categorization (enhanced version)
  private static categorizeTransaction(merchant: string, amount: number): CategoryType {
    const merchantLower = merchant.toLowerCase();
    
    // Food & Dining
    if (/swiggy|zomato|dominos|pizza|restaurant|food|cafe|starbucks|kfc|mcdonalds|subway|dunkin|kitchen|dining|meal|eat|cook|chef|bakery|sweet|snack|lunch|dinner|breakfast/i.test(merchantLower)) {
      return 'Food';
    }
    
    // Transportation
    if (/uber|ola|taxi|auto|bus|metro|train|petrol|fuel|parking|toll|transport|cab|ride|travel|rapido|namma yatri|indian oil|hp petrol|bharat petroleum/i.test(merchantLower)) {
      return 'Transport';
    }
    
    // Shopping
    if (/amazon|flipkart|myntra|ajio|nykaa|bigbasket|grofers|blinkit|shop|store|mall|market|buy|purchase|retail|fashion|clothing|electronics|mobile|laptop/i.test(merchantLower)) {
      return 'Shopping';
    }
    
    // ATM/Cash
    if (/atm|cash|withdraw|withdrawal|bank|branch/i.test(merchantLower)) {
      return 'ATM/Cash';
    }
    
    // Amount-based heuristics
    if (amount <= 500) return 'Food';
    if (amount >= 2000 && amount % 500 === 0) return 'ATM/Cash';
    
    return 'Others';
  }
  
  // Calculate parsing confidence
  private static calculateConfidence(sms: string, amount: number | null, type: TransactionType | null, merchant: string | null): number {
    let confidence = 0;
    
    if (amount) confidence += 0.4;
    if (type) confidence += 0.3;
    if (merchant && merchant !== 'Unknown Merchant') confidence += 0.3;
    
    if (/REF|UTR|TXN/i.test(sms)) confidence += 0.05;
    if (/A\/c|account/i.test(sms)) confidence += 0.05;
    
    return Math.min(confidence, 1.0);
  }

  // Extract bank code safely (no sensitive info)
  static extractBankCode(sms: string): string | undefined {
    const bankPatterns = {
      'SBI': /SBI|State Bank/i,
      'HDFC': /HDFC/i,
      'ICICI': /ICICI/i,
      'AXIS': /AXIS/i,
      'KOTAK': /KOTAK/i,
      'PNB': /PNB|Punjab National/i,
      'BOI': /Bank of India/i,
      'CANARA': /CANARA/i,
    };
    
    for (const [code, pattern] of Object.entries(bankPatterns)) {
      if (pattern.test(sms)) {
        return code;
      }
    }
    
    // UPI Apps
    if (/PhonePe/i.test(sms)) return 'PHONEPE';
    if (/Google Pay|GPay/i.test(sms)) return 'GPAY';
    if (/Paytm/i.test(sms)) return 'PAYTM';
    if (/Amazon Pay/i.test(sms)) return 'AMAZONPAY';
    
    return undefined;
  }

  // Validate SMS format
  static validateSMSFormat(sms: string): { isValid: boolean; reason?: string } {
    if (!sms || sms.trim().length < 10) {
      return { isValid: false, reason: 'SMS too short' };
    }
    
    if (!/Rs\.?|INR|₹|\d+/.test(sms)) {
      return { isValid: false, reason: 'No amount found' };
    }
    
    if (!/(?:debited|credited|debit|credit|paid|received|sent|transferred)/i.test(sms)) {
      return { isValid: false, reason: 'No transaction type found' };
    }
    
    return { isValid: true };
  }

  // Get parsing statistics
  static getParsingStats(): { totalParsed: number; successRate: number; commonMerchants: string[] } {
    // This would be implemented with actual usage tracking
    return {
      totalParsed: 0,
      successRate: 0,
      commonMerchants: []
    };
  }
}
