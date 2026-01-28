import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { BillEntry } from '../types/bill';
import { formatDateTime } from '../utils/date';
import { loadBills } from '../utils/storage';

function TransactionHistoryScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const [bills, setBills] = useState<BillEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const hydrateBills = useCallback(async () => {
    try {
      const storedBills = await loadBills();
      setBills(storedBills);
      setError(null);
    } catch {
      setError('Unable to load saved bills.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      hydrateBills();
    }, [hydrateBills]),
  );

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top + 24 }]}>
      <View style={styles.header}>
        <Text style={styles.kicker}>Transaction history</Text>
        <Text style={styles.title}>Past bills with friends</Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {error ? <Text style={styles.message}>{error}</Text> : null}
          {bills.length === 0 && !error ? (
            <Text style={styles.helperText}>
              Your saved bills will appear here once you add one.
            </Text>
          ) : (
            bills.map(bill => (
              <View key={bill.id} style={styles.billCard}>
                <View style={styles.billHeader}>
                  <View>
                    <Text style={styles.billTitle}>{bill.title}</Text>
                    <Text style={styles.billDate}>
                      {formatDateTime(bill.createdAt)}
                    </Text>
                  </View>
                  <Text style={styles.billAmount}>
                    ${bill.amount.toFixed(2)}
                  </Text>
                </View>
                <Text style={styles.photoNote}>{bill.photoNote}</Text>
                {bill.people.map(person => (
                  <View key={person.id} style={styles.billPersonRow}>
                    <Text style={styles.personName}>{person.name}</Text>
                    <Text style={styles.personShare}>
                      ${person.share.toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>
            ))
          )}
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
    paddingBottom: 32,
  },
  header: {
    marginBottom: 16,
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
  },
  scrollContent: {
    paddingBottom: 40,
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
  helperText: {
    color: colors.textTertiary,
    fontSize: 13,
  },
  message: {
    color: colors.warning,
    marginBottom: 16,
    fontSize: 13,
  },
  billCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  billTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  billDate: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  billAmount: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  photoNote: {
    color: '#AAB0C2',
    fontSize: 12,
    marginBottom: 12,
  },
  billPersonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  personName: {
    color: '#F1F2F8',
    fontSize: 14,
    fontWeight: '600',
  },
  personShare: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default TransactionHistoryScreen;
