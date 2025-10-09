// screens/HomeScreen.js
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import SMSInput from '../components/ui/SMSInput';
import { saveTransaction, subscribeToUserTransactions } from '../services/localStorageService';

const HomeScreen = () => {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // For now, we'll use a dummy user ID
  // In next phase, we'll add proper authentication
  const dummyUserId = 'demo-user-123';

  useEffect(() => {
    // Subscribe to real-time transactions
    const unsubscribe = subscribeToUserTransactions(dummyUserId, (transactions) => {
      setTransactions(transactions);
    });

    return () => unsubscribe();
  }, []);

  const handleTransactionParsed = async (parsedTransaction) => {
    setIsLoading(true);
    try {
      await saveTransaction(dummyUserId, parsedTransaction);
      console.log('Transaction saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save transaction');
      console.error(error);
    }
    setIsLoading(false);
  };

  const TransactionItem = ({ item }) => (
    <View style={styles.transactionItem}>
      <View style={styles.transactionHeader}>
        <Text style={styles.merchant}>{item.merchant}</Text>
        <Text style={[
          styles.amount, 
          { color: item.type === 'debit' ? '#FF3B30' : '#34C759' }
        ]}>
          {item.type === 'debit' ? '-' : '+'}₹{item.amount}
        </Text>
      </View>
      <View style={styles.transactionDetails}>
        <Text style={styles.category}>{item.category}</Text>
        <Text style={styles.date}>{item.date}</Text>
      </View>
      <Text style={styles.paymentMethod}>{item.paymentMethod}</Text>
    </View>
  );

  const calculateTotal = () => {
    return transactions.reduce((total, transaction) => {
      return transaction.type === 'debit' 
        ? total - transaction.amount 
        : total + transaction.amount;
    }, 0);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Smart Expense Tracker</Text>
        <Text style={styles.subtitle}>Track your expenses from SMS</Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Total Balance Change</Text>
        <Text style={[
          styles.summaryAmount,
          { color: calculateTotal() >= 0 ? '#34C759' : '#FF3B30' }
        ]}>
          ₹{Math.abs(calculateTotal()).toFixed(2)}
        </Text>
        <Text style={styles.transactionCount}>
          {transactions.length} transactions
        </Text>
      </View>

      <SMSInput onTransactionParsed={handleTransactionParsed} />

      <View style={styles.transactionsSection}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>
            No transactions yet. Add your first transaction above!
          </Text>
        ) : (
          <FlatList
            data={transactions}
            renderItem={({ item }) => <TransactionItem item={item} />}
            keyExtractor={item => item.id}
            scrollEnabled={false}
          />
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 5,
  },
  summaryCard: {
    backgroundColor: 'white',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 16,
    color: '#666',
  },
  summaryAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    marginVertical: 5,
  },
  transactionCount: {
    fontSize: 14,
    color: '#888',
  },
  transactionsSection: {
    padding: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    fontStyle: 'italic',
    padding: 20,
  },
  transactionItem: {
    backgroundColor: 'white',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    elevation: 2,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  merchant: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  transactionDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  category: {
    fontSize: 14,
    color: '#007AFF',
    backgroundColor: 'rgba(0,122,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  date: {
    fontSize: 12,
    color: '#666',
  },
  paymentMethod: {
    fontSize: 12,
    color: '#888',
  },
});

export default HomeScreen;
