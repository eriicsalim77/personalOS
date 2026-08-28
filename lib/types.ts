export type UserProfile = {
  name: string;
  destinationCity: string;
  budgetMin: number;
  budgetMax: number;
  moveInDate: string;
  workLocation: string;
  preferences?: string;
};

export type Connection = {
  id: string;
  firstName: string;
  lastName: string;
  company?: string;
  position?: string;
  connectedOn?: string;
  email?: string;
  city?: string;
  neighborhood?: string;
  degree: 1 | 2;
  type: 'direct' | 'connector';
  sfConnectionCount?: number;
  relevanceScore: number;
};

export type OutreachStatus = 'draft' | 'sent' | 'opened' | 'replied';

export type Outreach = {
  connectionId: string;
  draft: string;
  status: OutreachStatus;
  reply?: string;
  sentAt?: string;
  repliedAt?: string;
  opportunityId?: string;
};

export type Opportunity = {
  id: string;
  connectionId: string;
  priceMonthly: number;
  neighborhood: string;
  description: string;
  fitScore: number;
  fitBreakdown: { label: string; pass: boolean }[];
};

export type Step =
  | 'onboard'
  | 'connect'
  | 'rank'
  | 'activate'
  | 'track'
  | 'evaluate';
