// services/smsParserAPI.ts - API Service for SMS Parser
// Provides REST API endpoints for external integration

import { SMSParserService, SMSParseResult } from './smsParserService';
import { ParsedTransaction } from '../types';

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface SMSParseRequest {
  sms: string;
  userId?: string;
  includePrivacyReport?: boolean;
}

export interface SMSParseResponse {
  transaction: ParsedTransaction;
  privacyReport: string;
  confidence: number;
  bankCode?: string;
}

export class SMSParserAPI {
  
  // Parse SMS via API endpoint
  static async parseSMS(request: SMSParseRequest): Promise<APIResponse<SMSParseResponse>> {
    try {
      const { sms, includePrivacyReport = true } = request;
      
      if (!sms || sms.trim().length === 0) {
        return {
          success: false,
          error: 'SMS content is required',
          timestamp: new Date().toISOString()
        };
      }

      // Validate SMS format
      const validation = SMSParserService.validateSMSFormat(sms);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.reason || 'Invalid SMS format',
          timestamp: new Date().toISOString()
        };
      }

      // Parse the SMS
      const result: SMSParseResult = SMSParserService.parseTransaction(sms);
      
      if (!result.success || !result.transaction) {
        return {
          success: false,
          error: result.error || 'Failed to parse transaction',
          timestamp: new Date().toISOString()
        };
      }

      // Extract additional information
      const bankCode = SMSParserService.extractBankCode(sms);
      
      const response: SMSParseResponse = {
        transaction: result.transaction,
        privacyReport: includePrivacyReport ? result.privacyReport : 'Privacy report disabled',
        confidence: result.transaction.confidence,
        bankCode
      };

      return {
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: `API Error: ${error}`,
        timestamp: new Date().toISOString()
      };
    }
  }

  // Batch parse multiple SMS messages
  static async parseBatchSMS(smsList: string[]): Promise<APIResponse<SMSParseResponse[]>> {
    try {
      const results: SMSParseResponse[] = [];
      const errors: string[] = [];

      for (const sms of smsList) {
        const result = await this.parseSMS({ sms });
        if (result.success && result.data) {
          results.push(result.data);
        } else {
          errors.push(result.error || 'Unknown error');
        }
      }

      return {
        success: results.length > 0,
        data: results,
        error: errors.length > 0 ? `Some SMS failed to parse: ${errors.join(', ')}` : undefined,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: `Batch API Error: ${error}`,
        timestamp: new Date().toISOString()
      };
    }
  }

  // Get parsing statistics
  static async getParsingStats(): Promise<APIResponse<any>> {
    try {
      const stats = SMSParserService.getParsingStats();
      
      return {
        success: true,
        data: {
          ...stats,
          supportedBanks: ['SBI', 'HDFC', 'ICICI', 'AXIS', 'KOTAK', 'PNB', 'BOI', 'CANARA'],
          supportedUPI: ['PhonePe', 'Google Pay', 'Paytm', 'Amazon Pay'],
          supportedCategories: ['Food', 'Transport', 'Shopping', 'ATM/Cash', 'Others'],
          privacyFeatures: [
            'Account number masking',
            'Card number masking', 
            'Reference number masking',
            'UPI ID masking',
            'Local processing only'
          ]
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: `Stats API Error: ${error}`,
        timestamp: new Date().toISOString()
      };
    }
  }

  // Validate SMS format
  static async validateSMS(sms: string): Promise<APIResponse<{ isValid: boolean; reason?: string }>> {
    try {
      const validation = SMSParserService.validateSMSFormat(sms);
      
      return {
        success: true,
        data: validation,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: `Validation API Error: ${error}`,
        timestamp: new Date().toISOString()
      };
    }
  }

  // Extract privacy report
  static async getPrivacyReport(sms: string): Promise<APIResponse<any>> {
    try {
      const sensitiveInfo = SMSParserService.detectSensitiveInfo(sms);
      const privacyReport = SMSParserService.generatePrivacyReport(sms, sensitiveInfo.maskedPattern);
      
      return {
        success: true,
        data: {
          sensitiveInfo,
          privacyReport,
          maskedPattern: sensitiveInfo.maskedPattern
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: `Privacy API Error: ${error}`,
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Example usage for external integration
export const smsParserAPI = {
  // Simple function for external use
  parse: async (sms: string) => {
    const result = await SMSParserAPI.parseSMS({ sms });
    return result;
  },
  
  // Batch processing
  parseBatch: async (smsList: string[]) => {
    const result = await SMSParserAPI.parseBatchSMS(smsList);
    return result;
  },
  
  // Get service info
  getInfo: async () => {
    const result = await SMSParserAPI.getParsingStats();
    return result;
  }
};
