export type ReportExportType = 'PROJECT' | 'TEAM' | 'EMPLOYEE' | 'TASK' | 'SUBMISSION' | 'WORKFLOW';
export type ReportExportFormat = 'PDF' | 'EXCEL' | 'CSV';
export type ReportExportStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface ReportExportPayload {
  report_type: ReportExportType;
  export_format: ReportExportFormat;
  start_date?: string;
  end_date?: string;
}

export interface ReportExportHistoryItem {
  id: number;
  generated_by: number | null;
  generated_by_name?: string | null;
  report_type: ReportExportType;
  export_format: ReportExportFormat;
  start_date: string | null;
  end_date: string | null;
  status: ReportExportStatus;
  file: string | null;
  error_message: string;
  generated_at: string;
  completed_at: string | null;
}

export interface ReportExportHistoryResponse {
  count: number;
  results: ReportExportHistoryItem[];
}
