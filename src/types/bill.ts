export type PersonShare = {
  id: string;
  name: string;
  contact: string;
  share: number;
};

export type BillEntry = {
  id: string;
  title: string;
  amount: number;
  createdAt: string;
  people: PersonShare[];
  photoNote: string;
};
