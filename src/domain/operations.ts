export type AssignmentStatus = 'assigned' | 'departed' | 'arrived' | 'resolved' | 'cancelled';
export interface Assignment {
  id: string; incidentId: string; resourceId: string; status: AssignmentStatus;
  assignedAt: string; departedAt?: string; arrivedAt?: string; resolvedAt?: string; cancelledAt?: string;
}
export interface Activity { id: string; timestamp: string; action: string; detail: string }
export type CommunityResponseStatus = 'unassigned' | 'assigned' | 'en-route' | 'arrived' | 'assistance-confirmed' | 'resolved' | 'cancelled';
