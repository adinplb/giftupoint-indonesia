export type SectorType = 'coffee' | 'retail' | 'salon' | 'laundry' | 'bookstore' | 'beauty' | 'grocery' | 'restaurant';

export interface FAQItem {
  question: string;
  answer: string;
}

export interface SectorDetail {
  id: SectorType;
  name: string;
  emoji: string;
  title: string;
  description: string;
  placeholderName: string;
  placeholderValue: string;
  valueLabel: string;
  valueSuffix: string;
  pointsFormula: (val: number) => number;
  messageTemplate: (customerName: string, value: number, pointsEarned: number, totalPoints: number) => string;
}
