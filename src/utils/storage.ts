import AsyncStorage from '@react-native-async-storage/async-storage';
import { BillEntry } from '../types/bill';

const BILLS_KEY = 'oweMoneyPayMoney:bills';
const BIOMETRIC_ENABLED_KEY = 'oweMoneyPayMoney:biometricEnabled';

export const loadBills = async () => {
  const raw = await AsyncStorage.getItem(BILLS_KEY);
  if (!raw) {
    return [];
  }
  return JSON.parse(raw) as BillEntry[];
};

export const saveBills = async (bills: BillEntry[]) => {
  await AsyncStorage.setItem(BILLS_KEY, JSON.stringify(bills));
};

export const loadBiometricEnabled = async () => {
  const raw = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
  if (!raw) {
    return false;
  }
  return raw === 'true';
};

export const saveBiometricEnabled = async (enabled: boolean) => {
  await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, String(enabled));
};
