import type { AcademicProfile, AppState } from '../types';
import { jsPDF } from 'jspdf';
import { formatGPA, formatPercentage, computeCGPA, computePercentage } from './calculations';

// ─── JSON EXPORT / IMPORT ─────────────────────────────────────────────────────

export function exportJSON(state: Partial<AppState>): void {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  downloadBlob(blob, `gradecalc-backup-${dateStamp()}.json`);
}

export function importJSON(file: File): Promise<Partial<AppState>> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        resolve(parsed);
      } catch {
        reject(new Error('Invalid JSON file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

// ─── CSV EXPORT ───────────────────────────────────────────────────────────────

export function exportCSV(profile: AcademicProfile): void {
  const rows: string[][] = [];

  rows.push(['GradeCalc — Academic Report']);
  rows.push(['Profile:', profile.name]);
  if (profile.university) rows.push(['University:', profile.university]);
  if (profile.course) rows.push(['Course:', profile.course]);
  rows.push([]);

  for (const sem of profile.semesters) {
    rows.push([sem.name, `SGPA: ${formatGPA(sem.isManualEntry ? sem.manualSGPA ?? 0 : sem.sgpa, profile.decimalPrecision)}`]);
    rows.push(['Subject', 'Code', 'Credits', 'Grade', 'Grade Points', 'Weighted Points']);
    for (const sub of sem.subjects) {
      rows.push([
        sub.name,
        sub.code ?? '',
        String(sub.credits),
        sub.grade,
        String(sub.gradePoint),
        String(sub.credits * sub.gradePoint),
      ]);
    }
    rows.push([]);
  }

  const cgpaResult = computeCGPA(profile.semesters);
  rows.push(['Overall CGPA:', formatGPA(cgpaResult.cgpa, profile.decimalPrecision)]);
  rows.push(['Total Credits:', String(cgpaResult.totalCredits)]);

  const csvContent = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  downloadBlob(blob, `${profile.name}-academic-report-${dateStamp()}.csv`);
}

// ─── PDF EXPORT ───────────────────────────────────────────────────────────────

export function exportPDF(profile: AcademicProfile, percentageFormula: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 20;
  let y = margin;

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('GradeCalc — Academic Report', margin, 20);
  y = 40;

  doc.setTextColor(30, 30, 30);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Profile: ${profile.name}`, margin, y);
  y += 7;
  if (profile.university) {
    doc.setFont('helvetica', 'normal');
    doc.text(`University: ${profile.university}`, margin, y);
    y += 7;
  }
  if (profile.course) {
    doc.text(`Course: ${profile.course}`, margin, y);
    y += 7;
  }
  y += 5;

  for (const sem of profile.semesters) {
    if (y > 260) { doc.addPage(); y = margin; }

    // Semester header
    doc.setFillColor(241, 240, 253);
    doc.rect(margin, y - 5, pageWidth - margin * 2, 10, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    const semSGPA = sem.isManualEntry ? sem.manualSGPA ?? 0 : sem.sgpa;
    doc.text(`${sem.name}  —  SGPA: ${formatGPA(semSGPA, profile.decimalPrecision)}`, margin + 2, y + 2);
    y += 12;

    // Table header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text('Subject', margin, y);
    doc.text('Credits', 110, y);
    doc.text('Grade', 130, y);
    doc.text('GP', 150, y);
    doc.text('Weighted', 165, y);
    y += 6;
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, y, pageWidth - margin, y);
    y += 4;

    doc.setTextColor(30, 30, 30);
    doc.setFont('helvetica', 'normal');

    for (const sub of sem.subjects) {
      if (y > 275) { doc.addPage(); y = margin; }
      doc.text(sub.name.substring(0, 35), margin, y);
      doc.text(String(sub.credits), 110, y);
      doc.text(sub.grade, 130, y);
      doc.text(String(sub.gradePoint), 150, y);
      doc.text(String((sub.credits * sub.gradePoint).toFixed(2)), 165, y);
      y += 6;
    }
    y += 5;
  }

  if (y > 260) { doc.addPage(); y = margin; }
  const cgpaResult = computeCGPA(profile.semesters);
  const percentage = computePercentage(cgpaResult.cgpa, percentageFormula);

  doc.setFillColor(99, 102, 241);
  doc.rect(margin, y, pageWidth - margin * 2, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    `Overall CGPA: ${formatGPA(cgpaResult.cgpa, profile.decimalPrecision)}   |   Percentage: ${formatPercentage(percentage, 2)}   |   Credits: ${cgpaResult.totalCredits}`,
    margin + 4, y + 13
  );

  doc.save(`${profile.name}-academic-report-${dateStamp()}.pdf`);
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function csvEscape(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
