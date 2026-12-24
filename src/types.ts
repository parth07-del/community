export type UserRole = 'citizen' | 'admin' | 'worker';

export type WasteCategory =
  | 'Household Garbage'
  | 'Plastic Waste'
  | 'Construction Waste'
  | 'Overflowing Bins'
  | 'Roadside Dumping'
  | 'Drainage Waste';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplaintStatus =
  | 'Submitted'
  | 'Verified'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Closed';

export const WASTE_CATEGORIES: WasteCategory[] = [
  'Household Garbage',
  'Plastic Waste',
  'Construction Waste',
  'Overflowing Bins',
  'Roadside Dumping',
  'Drainage Waste',
];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const BELAGAVI_LOCALITIES = [
  'Tilakwadi',
  'Shahapur',
  'Angol',
  'Camp',
  'Vadgaon',
  'Udyambag',
] as const;

export type BelagaviLocality = (typeof BELAGAVI_LOCALITIES)[number];

export const LOCALITY_COORDS: Record<BelagaviLocality, [number, number]> = {
  Tilakwadi: [15.8398, 74.5042],
  Shahapur: [15.8471, 74.5138],
  Angol: [15.8295, 74.5096],
  Camp: [15.8618, 74.5034],
  Vadgaon: [15.8375, 74.5252],
  Udyambag: [15.8225, 74.4998],
};

export const DEPARTMENT_BY_CATEGORY: Record<WasteCategory, string> = {
  'Household Garbage': 'Door-to-Door Collection Wing',
  'Plastic Waste': 'Dry Waste & Recycling Unit',
  'Construction Waste': 'C&D Debris Management Cell',
  'Overflowing Bins': 'Solid Waste Transport Division',
  'Roadside Dumping': 'Enforcement & Clean Streets Squad',
  'Drainage Waste': 'Stormwater & Sanitation Engineering',
};

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  area: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerProfile {
  workerId: string;
  userId?: string;
  name: string;
  phone: string;
  locality: string;
  availability: 'Available' | 'On Duty' | 'Off Duty';
  activeTasks: number;
  completedTasks: number;
  createdAt: string;
  updatedAt: string;
}

export interface Complaint {
  complaintId: string;
  userId: string;
  citizenName: string;
  title: string;
  description: string;
  category: WasteCategory;
  imageUrl?: string;
  afterCleaningImageUrl?: string;
  latitude: number;
  longitude: number;
  address: string;
  locality: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assignedWorkerId?: string;
  assignedWorkerUserId?: string;
  assignedWorkerName?: string;
  department?: string;
  aiSummary?: string;
  completionRemarks?: string;
  citizenFeedback?: string;
  citizenRating?: number;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface PublicReport {
  complaintId: string;
  title: string;
  category: WasteCategory;
  locality: string;
  address: string;
  latitude: number;
  longitude: number;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  department?: string;
  imageUrl?: string;
  afterCleaningImageUrl?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintHistoryEntry {
  historyId: string;
  complaintId: string;
  previousStatus: string;
  newStatus: string;
  updatedBy: string;
  updatedByRole: 'citizen' | 'admin' | 'worker' | 'system';
  remarks?: string;
  timestamp: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  complaintId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AIWasteAnalysis {
  category: WasteCategory;
  description: string;
  priority: ComplaintPriority;
  department: string;
  isWasteDetected: boolean;
}

export interface AIHotspotInsights {
  headline: string;
  hotspotSummary: string;
  recommendations: {
    title: string;
    detail: string;
    locality: string;
  }[];
  resolutionNote: string;
  generatedAt: string;
  basedOnSampleData: boolean;
}
