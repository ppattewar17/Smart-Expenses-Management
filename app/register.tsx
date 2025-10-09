// app/register.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import { useAuth } from '../hooks/useAuth';
import { RegisterCredentials } from '../types';

export default function RegisterScreen() {
  const [credentials, setCredentials] = useState<RegisterCredentials>({
    email: '',
    password: '',
    confirmPassword: '',
    displayName: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const { register, error, clearError, isAuthenticated } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.navigate('/(tabs)' as any);
    }
  }, [isAuthenticated]);

  const validateForm = (): boolean => {
    clearError();

    if (!credentials.email || !credentials.password || !credentials.confirmPassword) {
      Alert.alert('⚠️ Missing Information', 'Please fill in all required fields');
      return false;
    }

    if (!credentials.email.includes('@')) {
      Alert.alert('⚠️ Invalid Email', 'Please enter a valid email address');
      return false;
    }

    if (credentials.password.length < 6) {
      Alert.alert('⚠️ Weak Password', 'Password must be at least 6 characters long');
      return false;
    }

    if (credentials.password !== credentials.confirmPassword) {
      Alert.alert('⚠️ Password Mismatch', 'Passwords do not match');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await register(credentials);
      Alert.alert(
        '🎉 Account Created!', 
        'Welcome to Smart Expense Tracker! You can now start tracking your expenses.',
        [
          {
            text: 'Get Started',
            onPress: () => router.navigate('/(tabs)' as any)
          }
        ]
      );
    } catch (err) {
      console.error('Registration failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const goToLogin = () => {
    router.navigate('/login' as any);
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.gradient}
        >
          <ThemedView style={styles.content}>
            {/* Header */}
            <View style={styles.header}>
              <Ionicons name="person-add" size={60} color="#667eea" />
              <ThemedText type="title" style={styles.title}>
                Create Account
              </ThemedText>
              <ThemedText type="default" style={styles.subtitle}>
                Join Smart Expense Tracker today
              </ThemedText>
            </View>

            {/* Register Form */}
            <ThemedView style={styles.formContainer}>
              <ThemedText type="subtitle" style={styles.formTitle}>
                Get Started
              </ThemedText>
              
              {error && (
                <ThemedView style={styles.errorContainer}>
                  <Ionicons name="warning" size={20} color="#FF3B30" />
                  <ThemedText style={styles.errorText}>{error}</ThemedText>
                </ThemedView>
              )}

              {/* Name Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="person" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Full Name (Optional)"
                  value={credentials.displayName}
                  onChangeText={(text) => setCredentials(prev => ({ ...prev, displayName: text }))}
                  autoCapitalize="words"
                  placeholderTextColor="#999"
                />
              </View>

              {/* Email Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="mail" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Email *"
                  value={credentials.email}
                  onChangeText={(text) => setCredentials(prev => ({ ...prev, email: text.toLowerCase().trim() }))}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  placeholderTextColor="#999"
                />
              </View>

              {/* Password Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  placeholder="Password (min 6 characters) *"
                  value={credentials.password}
                  onChangeText={(text) => setCredentials(prev => ({ ...prev, password: text }))}
                  secureTextEntry={!showPassword}
                  placeholderTextColor="#999"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.passwordToggle}
                >
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#666" 
                  />
                </TouchableOpacity>
              </View>

              {/* Confirm Password Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  placeholder="Confirm Password *"
                  value={credentials.confirmPassword}
                  onChangeText={(text) => setCredentials(prev => ({ ...prev, confirmPassword: text }))}
                  secureTextEntry={!showConfirmPassword}
                  placeholderTextColor="#999"
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.passwordToggle}
                >
                  <Ionicons 
                    name={showConfirmPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#666" 
                  />
                </TouchableOpacity>
              </View>

              {/* Password Strength Indicator */}
              {credentials.password.length > 0 && (
                <View style={styles.passwordStrength}>
                  <View style={styles.strengthIndicator}>
                    <View 
                      style={[
                        styles.strengthBar,
                        { 
                          backgroundColor: credentials.password.length >= 6 ? '#34C759' : '#FF3B30',
                          width: `${Math.min((credentials.password.length / 8) * 100, 100)}%`
                        }
                      ]} 
                    />
                  </View>
                  <ThemedText type="default" style={styles.strengthText}>
                    {credentials.password.length >= 8 ? 'Strong' : 
                     credentials.password.length >= 6 ? 'Good' : 'Weak'}
                  </ThemedText>
                </View>
              )}

              {/* Register Button */}
              <TouchableOpacity
                style={[styles.registerButton, isLoading && styles.disabledButton]}
                onPress={handleRegister}
                disabled={isLoading}
              >
                <LinearGradient
                  colors={['#667eea', '#764ba2']}
                  style={styles.buttonGradient}
                >
                  {isLoading ? (
                    <ThemedText type="defaultSemiBold" style={styles.buttonText}>
                      ⏳ Creating Account...
                    </ThemedText>
                  ) : (
                    <ThemedText type="defaultSemiBold" style={styles.buttonText}>
                      🎯 Create Account
                    </ThemedText>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Login Link */}
              <View style={styles.loginContainer}>
                <ThemedText type="default" style={styles.loginText}>
                  Already have an account?{' '}
                </ThemedText>
                <TouchableOpacity onPress={goToLogin}>
                  <ThemedText type="defaultSemiBold" style={styles.loginLink}>
                    Sign In
                  </ThemedText>
                </TouchableOpacity>
              </View>

              {/* Terms */}
              <View style={styles.termsContainer}>
                <ThemedText type="default" style={styles.termsText}>
                  By creating an account, you agree to our Terms of Service and Privacy Policy.
                </ThemedText>
              </View>
            </ThemedView>
          </ThemedView>
        </LinearGradient>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  gradient: {
    flex: 1,
    paddingTop: 50,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  title: {
    marginTop: 20,
    textAlign: 'center',
    color: '#333',
  },
  subtitle: {
    marginTop: 8,
    textAlign: 'center',
    opacity: 0.7,
  },
  formContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 30,
    elevation: 10,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
  },
  formTitle: {
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    color: '#FF3B30',
    marginLeft: 8,
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 15,
    backgroundColor: '#FAFAFA',
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 16,
    color: '#333',
  },
  passwordToggle: {
    padding: 5,
  },
  passwordStrength: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  strengthIndicator: {
    flex: 1,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthBar: {
    height: '100%',
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    minWidth: 50,
  },
  registerButton: {
    marginTop: 20,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginText: {
    color: '#666',
  },
  loginLink: {
    color: '#667eea',
  },
  termsContainer: {
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  termsText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 16,
  },
});
