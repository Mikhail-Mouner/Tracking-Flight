import type { AppData, ExportEnvelope } from '@/types/settings';
import { parseImportPayload } from '@/lib/validation';

export function buildExportEnvelope(data: AppData): ExportEnvelope {
  const includeKey = data.settings.includeKeyInExport;
  const settings = { ...data.settings };
  if (!includeKey) {
    delete settings.apiKey;
  }
  return {
    app: 'ek-flight-tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    flights: data.flights,
    activeFlightId: data.activeFlightId,
  };
}

export function exportFileName(date = new Date()): string {
  const stamp = date.toISOString().slice(0, 10);
  return `ek-flight-tracker-${stamp}.json`;
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function readJsonFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('That file is larger than 5 MB and cannot be imported.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.onload = () => {
      try {
        resolve(JSON.parse(String(reader.result)));
      } catch {
        reject(new Error('That file is not valid JSON.'));
      }
    };
    reader.readAsText(file);
  });
}

export { parseImportPayload };
