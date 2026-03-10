import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { getBiometricAvailability } from '../utils/biometrics';
import { loadBiometricEnabled, saveBiometricEnabled } from '../utils/storage';

type ProfileScreenProps = {
  onLogout: () => void;
};

function ProfileScreen({ onLogout }: ProfileScreenProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricChecked, setBiometricChecked] = useState(false);
  const [biometricError, setBiometricError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const hydrateBiometrics = async () => {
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
    hydrateBiometrics();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleBiometrics = async (enabled: boolean) => {
    if (enabled && !biometricAvailable) {
      setBiometricError('Biometrics are not available on this device.');
      return;
    }
    setBiometricEnabled(enabled);
    try {
      await saveBiometricEnabled(enabled);
      setBiometricError(null);
    } catch {
      setBiometricError('Unable to update biometric settings.');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top + 24 }]}>
      <View style={styles.card}>
        <Text style={styles.kicker}>Profile</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.helperText}>
          Manage your account settings and keep your expense splits tidy.
        </Text>
        <View style={styles.section}>
          <Text style={styles.label}>Account status</Text>
          <Text style={styles.value}>Active</Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.label}>Preferred currency</Text>
          <Text style={styles.value}>USD</Text>
        </View>
        <View style={styles.sectionDivider} />
        <Text style={styles.sectionTitle}>Security</Text>
        <Text style={styles.helperText}>
          Enable biometric login for faster access on supported devices.
        </Text>
        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.label}>Use biometrics</Text>
            <Text style={styles.settingHint}>
              Use Face ID, Touch ID, or fingerprint.
            </Text>
          </View>
          <Switch
            value={biometricEnabled}
            onValueChange={handleToggleBiometrics}
            disabled={!biometricAvailable && biometricChecked}
            thumbColor={biometricEnabled ? colors.accent : '#4B4E59'}
            trackColor={{ false: '#2B2D35', true: '#2E3A35' }}
          />
        </View>
        {biometricError ? (
          <Text style={styles.settingWarning}>{biometricError}</Text>
        ) : null}
        {biometricChecked && !biometricAvailable && !biometricError ? (
          <Text style={styles.settingWarning}>
            Biometrics are not available on this device.
          </Text>
        ) : null}
        <Pressable style={styles.button} onPress={onLogout}>
          <Text style={styles.buttonText}>Log out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingBottom: 32,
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
    marginBottom: 6,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  helperText: {
    color: colors.textTertiary,
    fontSize: 13,
    marginBottom: 20,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: 20,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  section: {
    marginBottom: 16,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 6,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  settingText: {
    flex: 1,
  },
  settingHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  settingWarning: {
    color: colors.warning,
    fontSize: 12,
    marginTop: 10,
  },
  value: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ProfileScreen;
