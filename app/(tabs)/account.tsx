// app/(tabs)/account.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { useAuth } from '../../hooks/useAuth';
import {
    ChangePasswordData,
    changeUserPassword,
    deleteUserAccount,
    getAuthErrorMessage,
    UpdateProfileData,
    updateUserProfile,
} from '../../services/firebaseService';
import { exportUserData, getUserStats } from '../../services/localStorageService';

interface UserStats {
  totalTransactions: number;
  totalSpent: number;
  totalReceived: number;
  netBalance: number;
  accountCreated: string;
  lastActivity: string;
}

export default function AccountScreen() {
  const { user, logout } = useAuth();
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);

  // Form states
  const [profileData, setProfileData] = useState<UpdateProfileData>({
    displayName: user?.displayName || '',
    email: user?.email || '',
  });
  const [passwordData, setPasswordData] = useState<ChangePasswordData>({
    currentPassword: '',
    newPassword: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    if (user) {
      loadUserStats();
    }
  }, [user]);

  const loadUserStats = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const stats = await getUserStats(user.uid);
      setUserStats(stats);
    } catch (error) {
      console.error('Error loading user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUserStats();
    setRefreshing(false);
  };

  const handleUpdateProfile = async () => {
    if (!profileData.displayName?.trim()) {
      Alert.alert('Error', 'Display name is required');
      return;
    }

    try {
      setLoading(true);
      await updateUserProfile(profileData);
      setShowEditProfile(false);
      Alert.alert('✅ Success', 'Profile updated successfully!');
    } catch (error: any) {
      Alert.alert('❌ Error', getAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (passwordData.newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      await changeUserPassword(passwordData);
      setShowChangePassword(false);
      setPasswordData({ currentPassword: '', newPassword: '' });
      setConfirmPassword('');
      Alert.alert('✅ Success', 'Password changed successfully!');
    } catch (error: any) {
      Alert.alert('❌ Error', getAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Continue', 
          style: 'destructive',
          onPress: () => setShowDeleteAccount(true)
        }
      ]
    );
  };

  const confirmDeleteAccount = async () => {
    if (!deletePassword) {
      Alert.alert('Error', 'Please enter your current password');
      return;
    }

    try {
      setLoading(true);
      await deleteUserAccount(deletePassword);
      Alert.alert('Account Deleted', 'Your account has been successfully deleted');
      router.replace('/login');
    } catch (error: any) {
      Alert.alert('❌ Error', getAuthErrorMessage(error));
      setDeletePassword('');
    } finally {
      setLoading(false);
    }
  };

  const handleExportData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userData = await exportUserData(user.uid);
      
      Alert.alert(
        '📊 Data Export',
        `Your data export is ready!\n\n` +
        `• User Profile: ✅\n` +
        `• Transactions: ${userData.transactions.length}\n` +
        `• Export Date: ${new Date(userData.exportDate).toLocaleDateString()}\n\n` +
        `Note: In a production app, this would download a JSON file.`,
        [{ text: 'OK', style: 'default' }]
      );
    } catch (error) {
      Alert.alert('❌ Error', 'Failed to export data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    console.log('handleLogout called');
    Alert.alert(
      '👋 Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            console.log('Logout confirmed, starting logout process...');
            try {
              setLoading(true);
              console.log('Calling logout function...');
              await logout();
              console.log('Logout successful, showing success alert...');
              Alert.alert('✅', 'Logged out successfully');
              console.log('Navigating to login...');
              router.replace('/login');
            } catch (error: any) {
              console.error('Logout error:', error);
              Alert.alert('❌ Error', `Failed to logout: ${error.message || 'Unknown error'}`);
            } finally {
              setLoading(false);
            }
          }
        },
      ]
    );
  };

  if (!user) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color="white" />
          </View>
          <View style={styles.profileInfo}>
            <ThemedText type="title" style={styles.userName}>
              {user.displayName || 'User'}
            </ThemedText>
            <ThemedText type="default" style={styles.userEmail}>
              {user.email}
            </ThemedText>
          </View>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => setShowEditProfile(true)}
          >
            <Ionicons name="pencil" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Statistics Cards */}
      {userStats && (
        <View style={styles.statsContainer}>
          <ThemedView style={styles.statCard}>
            <Ionicons name="receipt" size={24} color="#667eea" />
            <ThemedText type="defaultSemiBold" style={styles.statNumber}>
              {userStats.totalTransactions}
            </ThemedText>
            <ThemedText type="default" style={styles.statLabel}>
              Total Transactions
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <Ionicons name="trending-down" size={24} color="#FF3B30" />
            <ThemedText type="defaultSemiBold" style={styles.statNumber}>
              ₹{userStats.totalSpent.toFixed(0)}
            </ThemedText>
            <ThemedText type="default" style={styles.statLabel}>
              Total Spent
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <Ionicons name="trending-up" size={24} color="#34C759" />
            <ThemedText type="defaultSemiBold" style={styles.statNumber}>
              ₹{userStats.totalReceived.toFixed(0)}
            </ThemedText>
            <ThemedText type="default" style={styles.statLabel}>
              Total Received
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <Ionicons 
              name={userStats.netBalance >= 0 ? "wallet" : "alert-circle"} 
              size={24} 
              color={userStats.netBalance >= 0 ? "#34C759" : "#FF3B30"} 
            />
            <ThemedText type="defaultSemiBold" style={styles.statNumber}>
              ₹{Math.abs(userStats.netBalance).toFixed(0)}
            </ThemedText>
            <ThemedText type="default" style={styles.statLabel}>
              {userStats.netBalance >= 0 ? 'Net Surplus' : 'Net Deficit'}
            </ThemedText>
          </ThemedView>
        </View>
      )}

      {/* Account Management Section */}
      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Account Management
        </ThemedText>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => setShowEditProfile(true)}
        >
          <Ionicons name="person-outline" size={24} color="#667eea" />
          <View style={styles.menuItemContent}>
            <ThemedText type="defaultSemiBold">Edit Profile</ThemedText>
            <ThemedText type="default" style={styles.menuItemDesc}>
              Update your display name and email
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => setShowChangePassword(true)}
        >
          <Ionicons name="lock-closed-outline" size={24} color="#667eea" />
          <View style={styles.menuItemContent}>
            <ThemedText type="defaultSemiBold">Change Password</ThemedText>
            <ThemedText type="default" style={styles.menuItemDesc}>
              Update your account password
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={handleExportData}
        >
          <Ionicons name="download-outline" size={24} color="#667eea" />
          <View style={styles.menuItemContent}>
            <ThemedText type="defaultSemiBold">Export Data</ThemedText>
            <ThemedText type="default" style={styles.menuItemDesc}>
              Download your transaction data
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </ThemedView>

      {/* Account Info Section */}
      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Account Information
        </ThemedText>

        <View style={styles.infoItem}>
          <ThemedText type="default" style={styles.infoLabel}>Account Created</ThemedText>
          <ThemedText type="defaultSemiBold">
            {userStats ? new Date(userStats.accountCreated).toLocaleDateString() : 'Loading...'}
          </ThemedText>
        </View>

        <View style={styles.infoItem}>
          <ThemedText type="default" style={styles.infoLabel}>Last Activity</ThemedText>
          <ThemedText type="defaultSemiBold">
            {userStats ? new Date(userStats.lastActivity).toLocaleDateString() : 'Loading...'}
          </ThemedText>
        </View>

        <View style={styles.infoItem}>
          <ThemedText type="default" style={styles.infoLabel}>User ID</ThemedText>
          <ThemedText type="default" style={styles.userId}>
            {user.uid.substring(0, 8)}...
          </ThemedText>
        </View>
      </ThemedView>

      {/* Danger Zone */}
      <ThemedView style={[styles.section, styles.dangerSection]}>
        <ThemedText type="subtitle" style={[styles.sectionTitle, styles.dangerTitle]}>
          Danger Zone
        </ThemedText>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => {
            console.log('Logout button pressed');
            handleLogout();
          }}
        >
          <Ionicons name="log-out-outline" size={24} color="#FF9500" />
          <View style={styles.menuItemContent}>
            <ThemedText type="defaultSemiBold" style={styles.warningText}>Logout</ThemedText>
            <ThemedText type="default" style={styles.menuItemDesc}>
              Sign out from your account
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={handleDeleteAccount}
        >
          <Ionicons name="trash-outline" size={24} color="#FF3B30" />
          <View style={styles.menuItemContent}>
            <ThemedText type="defaultSemiBold" style={styles.dangerText}>Delete Account</ThemedText>
            <ThemedText type="default" style={styles.menuItemDesc}>
              Permanently delete your account and all data
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </ThemedView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditProfile}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              onPress={() => setShowEditProfile(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <ThemedText type="title" style={styles.modalTitle}>
              Edit Profile
            </ThemedText>
            <TouchableOpacity 
              onPress={handleUpdateProfile}
              style={styles.modalSaveButton}
              disabled={loading}
            >
              <ThemedText type="defaultSemiBold" style={styles.saveButtonText}>
                {loading ? 'Saving...' : 'Save'}
              </ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputSection}>
              <ThemedText type="defaultSemiBold" style={styles.inputLabel}>
                Display Name
              </ThemedText>
              <TextInput
                style={styles.textInput}
                value={profileData.displayName}
                onChangeText={(text) => setProfileData(prev => ({ ...prev, displayName: text }))}
                placeholder="Enter your display name"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputSection}>
              <ThemedText type="defaultSemiBold" style={styles.inputLabel}>
                Email Address
              </ThemedText>
              <TextInput
                style={styles.textInput}
                value={profileData.email}
                onChangeText={(text) => setProfileData(prev => ({ ...prev, email: text }))}
                placeholder="Enter your email"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#999"
              />
              <ThemedText type="default" style={styles.inputHint}>
                Changing email will require re-verification
              </ThemedText>
            </View>
          </View>
        </ThemedView>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={showChangePassword}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              onPress={() => setShowChangePassword(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <ThemedText type="title" style={styles.modalTitle}>
              Change Password
            </ThemedText>
            <TouchableOpacity 
              onPress={handleChangePassword}
              style={styles.modalSaveButton}
              disabled={loading}
            >
              <ThemedText type="defaultSemiBold" style={styles.saveButtonText}>
                {loading ? 'Updating...' : 'Update'}
              </ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputSection}>
              <ThemedText type="defaultSemiBold" style={styles.inputLabel}>
                Current Password
              </ThemedText>
              <TextInput
                style={styles.textInput}
                value={passwordData.currentPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, currentPassword: text }))}
                placeholder="Enter your current password"
                secureTextEntry
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputSection}>
              <ThemedText type="defaultSemiBold" style={styles.inputLabel}>
                New Password
              </ThemedText>
              <TextInput
                style={styles.textInput}
                value={passwordData.newPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, newPassword: text }))}
                placeholder="Enter new password (min 6 characters)"
                secureTextEntry
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputSection}>
              <ThemedText type="defaultSemiBold" style={styles.inputLabel}>
                Confirm New Password
              </ThemedText>
              <TextInput
                style={styles.textInput}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm your new password"
                secureTextEntry
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.passwordHints}>
              <ThemedText type="default" style={styles.inputHint}>
                Password Requirements:
              </ThemedText>
              <ThemedText type="default" style={styles.passwordRequirement}>
                • At least 6 characters long
              </ThemedText>
              <ThemedText type="default" style={styles.passwordRequirement}>
                • Should be different from current password
              </ThemedText>
            </View>
          </View>
        </ThemedView>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        visible={showDeleteAccount}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              onPress={() => setShowDeleteAccount(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <ThemedText type="title" style={[styles.modalTitle, { color: '#FF3B30' }]}>
              Delete Account
            </ThemedText>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.modalContent}>
            <View style={styles.warningSection}>
              <Ionicons name="warning" size={48} color="#FF3B30" />
              <ThemedText type="subtitle" style={styles.warningTitle}>
                This action cannot be undone!
              </ThemedText>
              <ThemedText type="default" style={styles.warningDescription}>
                Deleting your account will permanently remove:
              </ThemedText>
              
              <View style={styles.deletionList}>
                <View style={styles.deletionItem}>
                  <Ionicons name="checkmark" size={16} color="#FF3B30" />
                  <ThemedText type="default">Your profile information</ThemedText>
                </View>
                <View style={styles.deletionItem}>
                  <Ionicons name="checkmark" size={16} color="#FF3B30" />
                  <ThemedText type="default">All transaction records ({userStats?.totalTransactions || 0} transactions)</ThemedText>
                </View>
                <View style={styles.deletionItem}>
                  <Ionicons name="checkmark" size={16} color="#FF3B30" />
                  <ThemedText type="default">All financial data and analytics</ThemedText>
                </View>
                <View style={styles.deletionItem}>
                  <Ionicons name="checkmark" size={16} color="#FF3B30" />
                  <ThemedText type="default">Account access and login credentials</ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.inputSection}>
              <ThemedText type="defaultSemiBold" style={styles.inputLabel}>
                Enter your current password to confirm:
              </ThemedText>
              <TextInput
                style={[styles.textInput, styles.dangerInput]}
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder="Current password"
                secureTextEntry
                placeholderTextColor="#999"
              />
            </View>

            <TouchableOpacity 
              style={[styles.deleteButton, !deletePassword && styles.disabledButton]}
              onPress={confirmDeleteAccount}
              disabled={loading || !deletePassword}
            >
              <ThemedText type="defaultSemiBold" style={styles.deleteButtonText}>
                {loading ? '⏳ Deleting Account...' : '🗑️ Delete My Account'}
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setShowDeleteAccount(false)}
            >
              <ThemedText type="defaultSemiBold" style={styles.cancelButtonText}>
                Cancel
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </Modal>

      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 60, paddingBottom: 30, paddingHorizontal: 20 },
  profileSection: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255, 255, 255, 0.2)', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  profileInfo: { flex: 1 },
  userName: { color: 'white', marginBottom: 4 },
  userEmail: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 14 },
  editButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.2)', alignItems: 'center', justifyContent: 'center' },
  statsContainer: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, marginTop: -15, gap: 10 },
  statCard: { width: '47%', padding: 16, borderRadius: 12, alignItems: 'center', elevation: 3, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  statNumber: { fontSize: 18, marginTop: 8, marginBottom: 4 },
  statLabel: { fontSize: 12, opacity: 0.7, textAlign: 'center' },
  section: { marginHorizontal: 15, marginTop: 20, padding: 16, borderRadius: 12, elevation: 3, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  dangerSection: { borderWidth: 1, borderColor: 'rgba(255, 59, 48, 0.2)', backgroundColor: 'rgba(255, 59, 48, 0.05)' },
  sectionTitle: { marginBottom: 16 },
  dangerTitle: { color: '#FF3B30' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  menuItemContent: { flex: 1, marginLeft: 16 },
  menuItemDesc: { fontSize: 12, opacity: 0.6, marginTop: 2 },
  warningText: { color: '#FF9500' },
  dangerText: { color: '#FF3B30' },
  infoItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  infoLabel: { opacity: 0.7 },
  userId: { fontFamily: 'monospace', fontSize: 12, opacity: 0.6 },
  bottomSpacing: { height: 30 },
  modalContainer: { flex: 1, paddingTop: 50 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.1)' },
  modalCloseButton: { padding: 8 },
  modalTitle: { flex: 1, textAlign: 'center' },
  modalSaveButton: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#667eea', borderRadius: 8 },
  saveButtonText: { color: 'white' },
  placeholder: { width: 40 },
  modalContent: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  inputSection: { marginBottom: 20 },
  inputLabel: { marginBottom: 8 },
  textInput: { borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, backgroundColor: 'white' },
  dangerInput: { borderColor: '#FF3B30', backgroundColor: 'rgba(255, 59, 48, 0.05)' },
  inputHint: { fontSize: 12, opacity: 0.6, marginTop: 4 },
  passwordHints: { marginTop: 10, padding: 16, backgroundColor: 'rgba(0, 122, 255, 0.05)', borderRadius: 8 },
  passwordRequirement: { fontSize: 12, opacity: 0.7, marginTop: 2, marginLeft: 8 },
  warningSection: { alignItems: 'center', marginBottom: 30 },
  warningTitle: { color: '#FF3B30', marginTop: 16, marginBottom: 8, textAlign: 'center' },
  warningDescription: { textAlign: 'center', opacity: 0.8, marginBottom: 20 },
  deletionList: { alignSelf: 'stretch' },
  deletionItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, paddingHorizontal: 16 },
  deleteButton: { backgroundColor: '#FF3B30', paddingVertical: 16, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  disabledButton: { backgroundColor: '#ccc' },
  deleteButtonText: { color: 'white', fontSize: 16 },
  cancelButton: { paddingVertical: 16, alignItems: 'center', marginTop: 12 },
  cancelButtonText: { color: '#667eea', fontSize: 16 },
});
