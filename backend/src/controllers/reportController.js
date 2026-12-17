import { asyncHandler } from '../middleware/errorHandler.js';
import { generateReport } from '../services/reportService.js';

export const getReport = asyncHandler(async (_req, res) => {
  const report = await generateReport();
  res.json({ success: true, data: report });
});

export const downloadReportText = asyncHandler(async (_req, res) => {
  const report = await generateReport();
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="report.txt"');
  res.send(`${report.textReport}\n`);
});
