export type SubmissionStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'REVISION_REQUIRED';

export type SubmissionActivityAction =
  | 'CREATED'
  | 'UPDATED'
  | 'SUBMITTED'
  | 'REVIEW_STARTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'REVISION_REQUESTED'
  | 'RESUBMITTED'
  | 'ATTACHMENT_ADDED'
  | 'ATTACHMENT_REMOVED';

export interface SubmissionAttachment {
  id: number;
  submission: number;
  file: string;
  file_url: string | null;
  original_filename: string;
  file_size: number;
  content_type: string;
  uploaded_by: number | null;
  uploaded_by_name: string | null;
  created_at: string;
}

export interface Submission {
  id: number;
  task: number;
  task_code: string;
  task_title: string;
  project_name: string;

  submitted_by: number;
  submitted_by_name: string | null;

  submission_title: string;
  description: string;

  status: SubmissionStatus;

  reviewed_by: number | null;
  reviewed_by_name: string | null;

  review_comments: string;

  submitted_at: string | null;
  reviewed_at: string | null;

  revision_number: number;

  attachment_count: number;
  attachments: SubmissionAttachment[];

  created_at: string;
  updated_at: string;
}

export interface SubmissionPayload {
  task: number;
  submission_title: string;
  description: string;
}

export interface SubmissionReviewPayload {
  review_comments?: string;
}

export interface SubmissionActivity {
  id: number;
  submission: number;
  performed_by: number | null;
  performed_by_name: string;
  action: SubmissionActivityAction;
  description: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

export interface SubmissionListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Submission[];
}

export interface SubmissionActivityResponse {
  count: number;
  results: SubmissionActivity[];
}