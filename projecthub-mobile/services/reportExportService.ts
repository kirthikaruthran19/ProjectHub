import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { apiRequest, getAccessToken } from './api';
import type { ReportExportHistoryResponse, ReportExportPayload } from '../types/reportExport';

const API_ROOT = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '') + '/api';

function base64FromArrayBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return globalThis.btoa(binary);
}

function getFilename(disposition: string | null, fallback: string): string {
  return disposition?.match(/filename="?([^";]+)"?/i)?.[1] || fallback;
}

async function getErrorMessage(response: Response): Promise<string> {
  const data = await response.json().catch(() => null);
  return data?.error || data?.detail || data?.message || `Report export failed (${response.status}).`;
}

export async function downloadReport(payload: ReportExportPayload): Promise<void> {
  if (!API_ROOT.startsWith('http')) {
    throw new Error('Configure EXPO_PUBLIC_API_URL before exporting reports.');
  }

  const token = await getAccessToken();
  if (!token) throw new Error('Your session has expired. Please log in again.');

  const response = await fetch(`${API_ROOT}/reports/export/`, {
    method: 'POST',
    headers: {
      Accept: 'application/pdf, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, text/csv, application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) throw new Error(await getErrorMessage(response));

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.error || 'The server did not return a report file.');
  }

  const extension = payload.export_format === 'EXCEL' ? 'xlsx' : payload.export_format.toLowerCase();
  const filename = getFilename(
    response.headers.get('content-disposition'),
    `projecthub_${payload.report_type.toLowerCase()}.${extension}`
  );

  if (Platform.OS === 'web') {
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    return;
  }

  const fs = FileSystem as any;
  const directory = fs.cacheDirectory || fs.documentDirectory;
  if (!directory) throw new Error('File storage is not available on this device.');

  const fileUri = `${directory}${filename}`;
  const base64 = base64FromArrayBuffer(await response.arrayBuffer());
  await fs.writeAsStringAsync(fileUri, base64, { encoding: fs.EncodingType.Base64 });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: contentType || undefined,
      dialogTitle: 'Save or share ProjectHub report',
    });
  }
}

export async function getReportExportHistory(): Promise<ReportExportHistoryResponse> {
  return apiRequest<ReportExportHistoryResponse>(
    '/reports/export-history/',
    'GET',
    undefined,
    true
  );
}
