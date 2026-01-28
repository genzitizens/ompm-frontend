export const formatDateTime = (isoString: string) => {
  return new Date(isoString).toLocaleString();
};

export const nowIsoString = () => new Date().toISOString();
