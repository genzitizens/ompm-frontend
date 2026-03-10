import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { BillEntry } from '../types/bill';
import { formatDateTime } from '../utils/date';
import { loadBills, saveBills } from '../utils/storage';

function TransactionHistoryScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const [bills, setBills] = useState<BillEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [expandedBills, setExpandedBills] = useState<Set<string>>(
    () => new Set(),
  );
  const compactRowHeight = 88;

  const toggleExpanded = useCallback((billId: string) => {
    setExpandedBills(prev => {
      const next = new Set(prev);
      if (next.has(billId)) {
        next.delete(billId);
      } else {
        next.add(billId);
      }
      return next;
    });
  }, []);

  const hydrateBills = useCallback(async () => {
    try {
      const storedBills = await loadBills();
      setBills(storedBills);
      setError(null);
    } catch {
      setError('Unable to load saved bills.');
    }
  }, []);

  const confirmDeleteBill = useCallback(
    (bill: BillEntry) => {
      Alert.alert('Delete bill?', `Delete "${bill.title}" from your history?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updatedBills = bills.filter(item => item.id !== bill.id);
            setBills(updatedBills);
            try {
              await saveBills(updatedBills);
              setError(null);
            } catch {
              setError('Unable to update saved bills.');
            }
          },
        },
      ]);
    },
    [bills],
  );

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
            bills.map(bill => {
              const isExpanded = expandedBills.has(bill.id);
              return (
                <Swipeable
                  key={bill.id}
                  renderRightActions={() => (
                    <View
                      style={[
                        styles.deleteActionWrap,
                        { height: compactRowHeight },
                      ]}
                    >
                      <Pressable
                        style={styles.deleteAction}
                        onPress={() => confirmDeleteBill(bill)}
                      >
                        <Text style={styles.deleteActionText}>Delete</Text>
                      </Pressable>
                    </View>
                  )}
                  rightThreshold={48}
                  friction={2}
                  onSwipeableWillOpen={() => {
                    setExpandedBills(prev => {
                      if (!prev.has(bill.id)) {
                        return prev;
                      }
                      const next = new Set(prev);
                      next.delete(bill.id);
                      return next;
                    });
                  }}
                >
                  <Pressable
                    style={[
                      styles.billCard,
                      !isExpanded ? { minHeight: compactRowHeight } : null,
                      isExpanded ? styles.billCardExpanded : null,
                    ]}
                    onPress={() => toggleExpanded(bill.id)}
                  >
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
                    {isExpanded ? (
                      <>
                        <Text style={styles.photoNote}>{bill.photoNote}</Text>
                        {bill.people.map(person => (
                          <View key={person.id} style={styles.billPersonRow}>
                            <Text style={styles.personName}>{person.name}</Text>
                            <Text style={styles.personShare}>
                              ${person.share.toFixed(2)}
                            </Text>
                          </View>
                        ))}
                      </>
                    ) : (
                      <Text style={styles.compactHint}>
                        Tap to expand details
                      </Text>
                    )}
                  </Pressable>
                </Swipeable>
              );
            })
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
  billCardExpanded: {
    paddingBottom: 18,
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
    color: colors.textTertiary,
    fontSize: 12,
    marginBottom: 12,
  },
  billPersonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  compactHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  deleteActionWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteAction: {
    backgroundColor: '#E5484D',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 72,
  },
  deleteActionText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  personName: {
    color: colors.textPrimary,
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
