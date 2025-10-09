// app/(tabs)/explore.tsx
import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import ExpensePieChart from '../../components/ui/charts/PieChart';
import ExpenseLineChart from '../../components/ui/charts/LineChart';
import ExpenseBarChart from '../../components/ui/charts/BarChart';
import InsightsCards from '../../components/ui/InsightsCards';

import { useAuth } from '../../hooks/useAuth';
import { subscribeToUserTransactions } from '../../services/localStorageService';
import { Transaction } from '../../types';
import {
  getCategorySpending,
  getDailySpending,
  getMonthlySpending,
  calculateInsights,
} from '../../utils/chartHelpers';

export default function AnalyticsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToUserTransactions(user.uid, (transactions) => {
      setTransactions(transactions);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    // Refresh data (already handled by real-time subscription)
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  // Calculate all chart data
  const categoryData = getCategorySpending(transactions);
  const dailyData = getDailySpending(transactions);
  const monthlyData = getMonthlySpending(transactions);
  const insights = calculateInsights(transactions);

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <Ionicons name="analytics" size={60} color="#667eea" />
        <ThemedText type="title" style={styles.loadingText}>
          Loading Analytics...
        </ThemedText>
      </ThemedView>
    );
  }

  if (transactions.length === 0) {
    return (
      <ScrollView 
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ThemedView style={styles.header}>
          <ThemedText type="title">📊 Expense Analytics</ThemedText>
          <ThemedText type="default" style={styles.subtitle}>
            Your financial insights and trends
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.emptyState}>
          <Ionicons name="bar-chart-outline" size={80} color="#ccc" />
          <ThemedText type="subtitle" style={styles.emptyTitle}>
            No Data Yet
          </ThemedText>
          <ThemedText type="default" style={styles.emptyText}>
            Add some transactions to see your spending analytics and insights.
          </ThemedText>
        </ThemedView>
      </ScrollView>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <ThemedView style={styles.header}>
        <ThemedText type="title">📊 Expense Analytics</ThemedText>
        <ThemedText type="default" style={styles.subtitle}>
          Your financial insights and trends
        </ThemedText>
      </ThemedView>

      {/* Insights Cards */}
      <InsightsCards insights={insights} />

      {/* Category Breakdown - Pie Chart */}
      <ExpensePieChart 
        data={categoryData} 
        title="💰 Spending by Category" 
      />

      {/* Daily Spending Trend - Line Chart */}
      <ExpenseLineChart 
        data={dailyData} 
        title="📈 Daily Spending Trends" 
      />

      {/* Monthly Spending - Bar Chart */}
      <ExpenseBarChart 
        data={monthlyData} 
        title="📊 Monthly Spending Comparison" 
      />

      {/* Bottom spacing */}
      <ThemedView style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 20,
    color: '#667eea',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    alignItems: 'center',
  },
  subtitle: {
    marginTop: 8,
    opacity: 0.7,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyTitle: {
    marginTop: 20,
    marginBottom: 10,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 30,
  },
});
