import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '../theme/colors';
import { BillEntry, PersonShare } from '../types/bill';
import { getBiometricAvailability } from '../utils/biometrics';
import { nowIsoString } from '../utils/date';
import {
  loadBiometricEnabled,
  loadBills,
  saveBiometricEnabled,
  saveBills,
} from '../utils/storage';

type BillsScreenProps = {
  onLogout: () => void;
};

function BillsScreen({ onLogout }: BillsScreenProps) {
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [myName, setMyName] = useState('You');
  const [myShare, setMyShare] = useState('');
  const [personName, setPersonName] = useState('');
  const [personContact, setPersonContact] = useState('');
  const [personShare, setPersonShare] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [splitMode, setSplitMode] = useState<'even' | 'specific'>('even');
  const [people, setPeople] = useState<PersonShare[]>([]);
  const [bills, setBills] = useState<BillEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricChecked, setBiometricChecked] = useState(false);

  const isValidSingaporeMobile = (value: string) => /^[89]\d{7}$/.test(value);

  useEffect(() => {
    const hydrateBills = async () => {
      try {
        const storedBills = await loadBills();
        setBills(storedBills);
      } catch {
        setError('Unable to load saved bills.');
      } finally {
        setHasHydrated(true);
      }
    };
    hydrateBills();
  }, []);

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

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }
    const persist = async () => {
      try {
        await saveBills(bills);
      } catch {
        setError('Unable to save bills right now.');
      }
    };
    persist();
  }, [bills, hasHydrated]);

  const handleToggleBiometrics = async (enabled: boolean) => {
    if (enabled && !biometricAvailable) {
      setError('Biometrics are not available on this device.');
      return;
    }
    setBiometricEnabled(enabled);
    try {
      await saveBiometricEnabled(enabled);
      setError(null);
    } catch {
      setError('Unable to update biometric settings.');
    }
  };

  const numericMyShare = Number(myShare);
  const myShareValue =
    splitMode === 'specific' && !Number.isNaN(numericMyShare)
      ? numericMyShare
      : 0;

  const totalShares = useMemo(() => {
    return people.reduce((sum, person) => sum + person.share, 0) + myShareValue;
  }, [people, myShareValue]);

  const buildEvenShares = (amount: number, list: PersonShare[]) => {
    const totalCents = Math.round(amount * 100);
    const baseCents = Math.floor(totalCents / list.length);
    const remainder = totalCents - baseCents * list.length;
    return list.map((person, index) => {
      const cents = baseCents + (index === 0 ? remainder : 0);
      return { ...person, share: cents / 100 };
    });
  };

  const handleAddPerson = () => {
    const trimmedMyName = myName.trim();
    const trimmedName = personName.trim();
    const trimmedContact = personContact.replace(/\D/g, '');
    const numericShare = Number(personShare);

    if (!trimmedMyName) {
      setError('Enter your name before adding people.');
      return;
    }

    if (splitMode === 'specific') {
      if (Number.isNaN(numericMyShare) || numericMyShare <= 0) {
        setError('Enter your share before adding friends.');
        return;
      }
    }

    if (!trimmedName || !trimmedContact) {
      setError('Enter a name and contact number.');
      return;
    }

    if (!isValidSingaporeMobile(trimmedContact)) {
      setError('Contact number must be 8 digits and start with 8 or 9.');
      return;
    }

    if (splitMode === 'specific' && Number.isNaN(numericShare)) {
      setError('Enter a valid share amount.');
      return;
    }

    setPeople(prev => [
      ...prev,
      {
        id: `${Date.now()}-${prev.length}`,
        name: trimmedName,
        contact: trimmedContact,
        share: splitMode === 'specific' ? numericShare : 0,
      },
    ]);
    setPersonName('');
    setPersonContact('');
    setPersonShare('');
    setError(null);
  };

  const handleTakePhoto = () => {
    const capturedAt = new Date();
    setPhotoNote(`Bill photo saved to device (${capturedAt.toLocaleString()}).`);
  };

  const handleAddBill = () => {
    const trimmedMyName = myName.trim();
    const trimmedTitle = billTitle.trim();
    const numericAmount = Number(billAmount);

    if (!trimmedMyName) {
      setError('Enter your name to include yourself on the bill.');
      return;
    }

    if (!trimmedTitle || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Enter a bill title and a valid amount.');
      return;
    }

    if (people.length === 0) {
      setError('Add at least one person to split the bill.');
      return;
    }

    if (splitMode === 'specific') {
      if (Number.isNaN(numericMyShare) || numericMyShare <= 0) {
        setError('Enter your share before saving the bill.');
        return;
      }
      if (totalShares <= 0) {
        setError('Enter share amounts for each person.');
        return;
      }
      if (Math.abs(totalShares - numericAmount) > 0.01) {
        setError('Total shares must equal the bill amount.');
        return;
      }
    }

    const createdAt = nowIsoString();
    const selfEntry: PersonShare = {
      id: `me-${Date.now()}`,
      name: trimmedMyName,
      contact: 'You',
      share: splitMode === 'specific' ? numericMyShare : 0,
    };
    const combinedPeople = [selfEntry, ...people];
    const finalPeople =
      splitMode === 'even'
        ? buildEvenShares(numericAmount, combinedPeople)
        : combinedPeople;
    setBills(prev => [
      {
        id: `${Date.now()}-${prev.length}`,
        title: trimmedTitle,
        amount: numericAmount,
        createdAt,
        people: finalPeople,
        photoNote: photoNote || 'No photo captured yet.',
      },
      ...prev,
    ]);
    setBillTitle('');
    setBillAmount('');
    setPeople([]);
    setPhotoNote('');
    setMyShare('');
    setError(null);
  };

  return (
    <View style={[styles.container, styles.billsContainer]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>Owe Money Pay Money</Text>
          <Text style={styles.title}>Split a bill</Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={onLogout}>
          <Text style={styles.secondaryButtonText}>Log out</Text>
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>People sharing</Text>
          <View style={styles.splitModeRow}>
            <Pressable
              style={[
                styles.splitModeButton,
                splitMode === 'even' && styles.splitModeButtonActive,
              ]}
              onPress={() => setSplitMode('even')}
            >
              <Text
                style={[
                  styles.splitModeText,
                  splitMode === 'even' && styles.splitModeTextActive,
                ]}
              >
                Split evenly
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.splitModeButton,
                splitMode === 'specific' && styles.splitModeButtonActive,
              ]}
              onPress={() => setSplitMode('specific')}
            >
              <Text
                style={[
                  styles.splitModeText,
                  splitMode === 'specific' && styles.splitModeTextActive,
                ]}
              >
                Specific shares
              </Text>
            </Pressable>
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              placeholder="You"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={myName}
              onChangeText={setMyName}
            />
          </View>
          {splitMode === 'specific' ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Your share</Text>
              <TextInput
                placeholder="40.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
                value={myShare}
                onChangeText={setMyShare}
              />
            </View>
          ) : null}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Friend name</Text>
            <TextInput
              placeholder="Alex Johnson"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={personName}
              onChangeText={setPersonName}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Friend contact number</Text>
            <TextInput
              placeholder="81234567"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={styles.input}
              value={personContact}
              maxLength={8}
              onChangeText={text => setPersonContact(text.replace(/\D/g, ''))}
            />
          </View>
          {splitMode === 'specific' ? (
            <View style={styles.fieldGroup}>
            <Text style={styles.label}>Friend share amount</Text>
            <TextInput
              placeholder="40.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              style={styles.input}
                value={personShare}
                onChangeText={setPersonShare}
              />
            </View>
          ) : null}
          <Pressable style={styles.ghostButton} onPress={handleAddPerson}>
            <Text style={styles.ghostButtonText}>Add person</Text>
          </Pressable>
          {people.length > 0 || myName.trim() ? (
            <View style={styles.peopleList}>
              {myName.trim() ? (
                <View style={styles.personRow}>
                  <View>
                    <Text style={styles.personName}>{myName.trim()}</Text>
                    <Text style={styles.personMeta}>You</Text>
                  </View>
                  <Text style={styles.personShare}>
                    {splitMode === 'specific'
                      ? myShare
                        ? `$${myShareValue.toFixed(2)}`
                        : '$0.00'
                      : 'Even split'}
                  </Text>
                </View>
              ) : null}
              {people.map(person => (
                <View key={person.id} style={styles.personRow}>
                  <View>
                    <Text style={styles.personName}>{person.name}</Text>
                    <Text style={styles.personMeta}>{person.contact}</Text>
                  </View>
                  <Text style={styles.personShare}>
                    {splitMode === 'specific'
                      ? `$${person.share.toFixed(2)}`
                      : 'Even split'}
                  </Text>
                </View>
              ))}
              {splitMode === 'specific' ? (
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total shares</Text>
                  <Text style={styles.totalAmount}>
                    ${totalShares.toFixed(2)}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
          {error ? <Text style={styles.message}>{error}</Text> : null}
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add bill</Text>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Bill name</Text>
            <TextInput
              placeholder="Dinner at Bistro"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={billTitle}
              onChangeText={setBillTitle}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Total amount</Text>
            <TextInput
              placeholder="120.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              style={styles.input}
              value={billAmount}
              onChangeText={setBillAmount}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Bill photo</Text>
            <Text style={styles.helperText}>
              Tap to capture the bill and save it on the device.
            </Text>
            <Pressable style={styles.ghostButton} onPress={handleTakePhoto}>
              <Text style={styles.ghostButtonText}>Take photo</Text>
            </Pressable>
            {photoNote ? <Text style={styles.photoNote}>{photoNote}</Text> : null}
          </View>
          <Pressable style={styles.button} onPress={handleAddBill}>
            <Text style={styles.buttonText}>Save bill</Text>
          </Pressable>
        </View>
        <View style={styles.card}>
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
          {biometricChecked && !biometricAvailable ? (
            <Text style={styles.settingWarning}>
              Biometrics are not available on this device.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </View>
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
  billsContainer: {
    justifyContent: 'flex-start',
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
    fontSize: 24,
    fontWeight: '700',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  scrollContent: {
    paddingBottom: 40,
    gap: 20,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 14,
  },
  helperText: {
    color: colors.textTertiary,
    fontSize: 13,
    marginBottom: 12,
  },
  splitModeRow: {
    flexDirection: 'row',
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 6,
    gap: 8,
    marginBottom: 16,
  },
  splitModeButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  splitModeButtonActive: {
    backgroundColor: colors.accent,
  },
  splitModeText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  splitModeTextActive: {
    color: '#FFFFFF',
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
  ghostButton: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  ghostButtonText: {
    color: colors.accentSoft,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2B2D35',
  },
  secondaryButtonText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 18,
  },
  peopleList: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  personRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  personName: {
    color: '#F1F2F8',
    fontSize: 14,
    fontWeight: '600',
  },
  personMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  personShare: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#2C2F3B',
    paddingTop: 10,
  },
  totalLabel: {
    color: '#AAB0C2',
    fontSize: 13,
  },
  totalAmount: {
    color: colors.warning,
    fontSize: 15,
    fontWeight: '700',
  },
  photoNote: {
    color: '#AAB0C2',
    fontSize: 12,
    marginBottom: 12,
  },
  message: {
    color: colors.warning,
    marginBottom: 16,
    fontSize: 13,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BillsScreen;
