import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '../theme/colors';
import {
  getBiometricAvailability,
  promptBiometric,
} from '../utils/biometrics';
import { loadBiometricEnabled } from '../utils/storage';

type LoginScreenProps = {
  onLoginSuccess: () => void;
};

function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricChecked, setBiometricChecked] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadBiometrics = async () => {
      try {
        const [enabled, availability] = await Promise.all([
          loadBiometricEnabled(),
          getBiometricAvailability(),
        ]);
        if (!isMounted) {
          return;
        }
        setBiometricEnabled(enabled);
        setBiometricAvailable(availability.available);
      } catch {
        if (isMounted) {
          setBiometricAvailable(false);
        }
      } finally {
        if (isMounted) {
          setBiometricChecked(true);
        }
      }
    };
    loadBiometrics();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogin = () => {
    const normalizedUser = username.trim();
    const isValid = normalizedUser === 'admin' && password === 'password';
    setMessage(isValid ? 'Welcome back, admin.' : 'Invalid credentials.');
    if (isValid) {
      onLoginSuccess();
    }
  };

  const handleBiometricLogin = async () => {
    setMessage(null);
    try {
      const { success } = await promptBiometric('Log in to Owe Money Pay Money');
      if (success) {
        setMessage('Biometric authentication successful.');
        onLoginSuccess();
      } else {
        setMessage('Biometric authentication cancelled.');
      }
    } catch {
      setMessage('Biometric authentication failed.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: 'padding', android: undefined })}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.kicker}>Owe Money Pay Money</Text>
        <Text style={styles.title}>Log in</Text>
        <View style={styles.fieldGroup}>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="username"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            returnKeyType="next"
          />
        </View>
        <View style={styles.fieldGroup}>
          <View style={styles.inputRow}>
            <TextInput
              autoCapitalize="none"
              placeholder="password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              style={[styles.input, styles.inputWithAction]}
              value={password}
              onChangeText={setPassword}
              returnKeyType="done"
            />
            <Pressable
              style={styles.showToggle}
              onPress={() => setShowPassword(prev => !prev)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              accessibilityHint="Toggles password visibility"
            >
              <Text style={styles.showToggleText}>
                {showPassword ? 'Hide' : 'Show'}
              </Text>
            </Pressable>
          </View>
        </View>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Pressable style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Sign in</Text>
        </Pressable>
        {biometricEnabled && biometricAvailable ? (
          <Pressable
            style={styles.ghostButton}
            onPress={handleBiometricLogin}
          >
            <Text style={styles.ghostButtonText}>Use biometrics</Text>
          </Pressable>
        ) : null}
        {biometricChecked && biometricEnabled && !biometricAvailable ? (
          <Text style={styles.helperText}>
            Biometrics are enabled but not available on this device.
          </Text>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingVertical: 32,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 6,
  },
  kicker: {
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontSize: 12,
    marginBottom: 12,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 24,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  label: {
    color: '#D6D8E0',
    fontSize: 13,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.input,
    borderRadius: 14,
    color: colors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: 14,
  },
  inputWithAction: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 14,
  },
  showToggle: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  showToggleText: {
    color: colors.accentSoft,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  message: {
    color: colors.warning,
    marginBottom: 16,
    fontSize: 13,
  },
  helperText: {
    color: colors.textTertiary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 10,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  ghostButton: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 12,
  },
  ghostButtonText: {
    color: colors.accentSoft,
    fontSize: 15,
    fontWeight: '600',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    color: '#6C7184',
    fontSize: 12,
    marginTop: 24,
  },
});

export default LoginScreen;
