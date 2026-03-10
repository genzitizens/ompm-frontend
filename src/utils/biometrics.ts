import RNBiometrics from 'react-native-biometrics';

export type BiometricAvailability = {
  available: boolean;
  biometryType?: string;
};

export const getBiometricAvailability =
  async (): Promise<BiometricAvailability> => {
    const biometrics = new RNBiometrics();
    const { available, biometryType } = await biometrics.isSensorAvailable();
    return { available, biometryType };
  };

export const promptBiometric = async (promptMessage: string) => {
  const biometrics = new RNBiometrics();
  return biometrics.simplePrompt({ promptMessage });
};
