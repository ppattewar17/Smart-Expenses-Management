// app/(tabs)/index.tsx
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';

import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import MiniChart from '../../components/ui/charts/MiniChart';
import LearningAnalytics from '../../components/ui/LearningAnalytics';
import ManualTransactionForm from '../../components/ui/ManualTransactionForm';
import QuickInsights from '../../components/ui/QuickInsights';
import SMSInput from '../../components/ui/SMSInput';
import SpendingAlerts from '../../components/ui/SpendingAlerts';

import { router } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { saveTransaction, subscribeToUserTransactions } from '../../services/localStorageService';
import { ParsedTransaction, Transaction } from '../../types';
import {
    calculateInsights,
    getCategorySpending,
    getDailySpending
} from '../../utils/chartHelpers';

export default function HomeScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showManualForm, setShowManualForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToUserTransactions(user.uid, (transactions) => {
      setTransactions(transactions);
    });
    return () => unsubscribe();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const handleTransactionParsed = async (parsedTransaction: ParsedTransaction) => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    try {
      await saveTransaction(user.uid, parsedTransaction);
      console.log('Transaction saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save transaction');
      console.error(error);
    }
  };

  const handleManualTransaction = async (transactionData: any) => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    setIsLoading(true);
    try {
      const manualTransaction = {
        ...transactionData,
        date: new Date().toLocaleDateString('en-IN'),
        rawSMS: `Manual entry: ${transactionData.merchant}`,
        confidence: 1.0,
        timestamp: new Date(),
      };

      await saveTransaction(user.uid, manualTransaction);
      setShowManualForm(false);
      Alert.alert('✅ Success', 'Transaction added successfully!');
    } catch (error) {
      Alert.alert('❌ Error', 'Failed to add transaction');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      '👋 Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              Alert.alert('✅', 'Logged out successfully');
              router.replace('/login');
            } catch (error: any) {
              console.error('Logout error:', error);
              Alert.alert('❌ Error', 'Failed to logout. Please try again.');
            }
          }
        },
      ]
    );
  };

  // Calculate data for components
  const insights = calculateInsights(transactions);
  const dailyData = getDailySpending(transactions);
  const categoryData = getCategorySpending(transactions);

  // Prepare mini chart data
  const spendingTrend = dailyData.map(d => d.amount);
  const spendingLabels = dailyData.map(d => d.date);

  const TransactionItem: React.FC<{ item: Transaction }> = ({ item }) => (
    <ThemedView style={styles.transactionItem}>
      <View style={styles.transactionLeft}>
        <View style={styles.transactionIcon}>
          <Ionicons 
            name={item.type === 'debit' ? 'arrow-down' : 'arrow-up'} 
            size={16} 
            color={item.type === 'debit' ? '#FF3B30' : '#34C759'} 
          />
        </View>
        <View style={styles.transactionInfo}>
          <ThemedText type="defaultSemiBold" style={styles.merchant}>
            {item.merchant}
          </ThemedText>
          <ThemedText type="default" style={styles.transactionMeta}>
            {item.category} • {item.paymentMethod}
          </ThemedText>
        </View>
      </View>
      
      <View style={styles.transactionRight}>
        <ThemedText 
          type="defaultSemiBold" 
          style={[
            styles.amount, 
            { color: item.type === 'debit' ? '#FF3B30' : '#34C759' }
          ]}
        >
          {item.type === 'debit' ? '-' : '+'}₹{item.amount}
        </ThemedText>
        <ThemedText type="default" style={styles.date}>
          {item.date}
        </ThemedText>
      </View>
    </ThemedView>
  );

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header with User Info */}
      <ThemedView style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.titleContainer}>
            <ThemedText type="title">💰 Smart Expense</ThemedText>
            <TouchableOpacity 
              style={styles.logoButton}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={32} color="#667eea" />
            </TouchableOpacity>
          </View>
          <ThemedText type="default" style={styles.welcomeText}>
            Welcome back, {user?.displayName || user?.email?.split('@')[0] || 'User'}!
          </ThemedText>
        </View>
      </ThemedView>

      {/* Balance Overview */}
      <ThemedView style={styles.balanceCard}>
        <ThemedText type="default" style={styles.balanceLabel}>
          Current Balance
        </ThemedText>
        <ThemedText 
          type="title"
          style={[
            styles.balanceAmount,
            { color: insights.netBalance >= 0 ? '#34C759' : '#FF3B30' }
          ]}
        >
          ₹{Math.abs(insights.netBalance).toFixed(2)}
        </ThemedText>
        <ThemedText type="default" style={styles.balanceSubtext}>
          {insights.netBalance >= 0 ? '↗️ Surplus' : '↘️ Deficit'} • {transactions.length} transactions
        </ThemedText>
      </ThemedView>

      {/* Mini Charts Row */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.miniChartsContainer}
        contentContainerStyle={styles.miniChartsContent}
      >
        <MiniChart
          title="Daily Spending"
          value={`₹${insights.avgDailySpending.toFixed(0)}`}
          data={spendingTrend}
          labels={spendingLabels}
          color="#FF6B6B"
          backgroundColor="rgba(255, 107, 107, 0.1)"
        />
        
        <MiniChart
          title="Total Spent"
          value={`₹${insights.totalSpent.toFixed(0)}`}
          data={categoryData.map(c => c.population)}
          labels={categoryData.map(c => c.name)}
          color="#4ECDC4"
          backgroundColor="rgba(78, 205, 196, 0.1)"
        />
        
        <MiniChart
          title="Top Category"
          value={insights.topCategory}
          data={[insights.topCategoryAmount, insights.totalSpent - insights.topCategoryAmount]}
          labels={[insights.topCategory, 'Others']}
          color="#45B7D1"
          backgroundColor="rgba(69, 183, 209, 0.1)"
        />
      </ScrollView>

      {/* AI Learning Analytics */}
      <LearningAnalytics userId={user?.uid || 'demo-user'} />

      {/* Spending Alerts */}
      <SpendingAlerts insights={insights} />

      {/* Quick Insights */}
      <QuickInsights insights={insights} />

      {/* Action Buttons */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => setShowManualForm(true)}
        >
          <Ionicons name="add-circle" size={24} color="white" />
          <ThemedText type="defaultSemiBold" style={styles.actionButtonText}>
            Add Manual
          </ThemedText>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={() => {
            Alert.alert(
              '🧠 AI SMS Parser', 
              '• Copy bank SMS messages\n• Paste in the SMS input below\n• AI will smart-categorize automatically\n• Correct wrong categories to teach AI',
              [{ text: 'Got it!', style: 'default' }]
            );
          }}
        >
          <Ionicons name="bulb" size={24} color="#667eea" />
          <ThemedText type="defaultSemiBold" style={[styles.actionButtonText, { color: '#667eea' }]}>
            AI Help
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* Smart SMS Input */}
      <SMSInput onTransactionParsed={handleTransactionParsed} />

      {/* Recent Transactions */}
      <ThemedView style={styles.transactionsSection}>
        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            📊 Recent Transactions
          </ThemedText>
          {transactions.length > 5 && (
            <TouchableOpacity>
              <ThemedText type="default" style={styles.viewAllText}>
                View All
              </ThemedText>
            </TouchableOpacity>
          )}
        </View>

        {transactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={60} color="#ccc" />
            <ThemedText type="default" style={styles.emptyText}>
              No transactions yet
            </ThemedText>
            <ThemedText type="default" style={styles.emptySubtext}>
              Add your first transaction using AI-powered SMS parsing or manual entry
            </ThemedText>
          </View>
        ) : (
          <FlatList
            data={transactions.slice(0, 5)} // Show only first 5
            renderItem={({ item }) => <TransactionItem item={item} />}
            keyExtractor={item => item.id || Math.random().toString()}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
          />
        )}
      </ThemedView>

      {/* Manual Transaction Form Modal */}
      <ManualTransactionForm
        visible={showManualForm}
        onClose={() => setShowManualForm(false)}
        onSubmit={handleManualTransaction}
        isLoading={isLoading}
      />

      {/* Bottom spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  logoButton: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(102, 126, 234, 0.1)',
  },
  welcomeText: {
    marginTop: 5,
    opacity: 0.7,
  },
  balanceCard: {
    marginHorizontal: 15,
    marginBottom: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  balanceLabel: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  balanceSubtext: {
    fontSize: 14,
    opacity: 0.6,
  },
  miniChartsContainer: {
    marginVertical: 10,
  },
  miniChartsContent: {
    paddingHorizontal: 10,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 10,
    marginVertical: 15,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#667eea',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#667eea',
  },
  actionButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  transactionsSection: {
    marginHorizontal: 15,
    marginTop: 10,
    padding: 16,
    borderRadius: 12,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    flex: 1,
  },
  viewAllText: {
    color: '#667eea',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    marginTop: 15,
    marginBottom: 5,
  },
  emptySubtext: {
    opacity: 0.6,
    textAlign: 'center',
    lineHeight: 18,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  merchant: {
    fontSize: 16,
    marginBottom: 2,
  },
  transactionMeta: {
    fontSize: 12,
    opacity: 0.6,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  date: {
    fontSize: 12,
    opacity: 0.6,
  },
  bottomSpacing: {
    height: 30,
  },
});
