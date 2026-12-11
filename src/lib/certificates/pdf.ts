import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function buildCompletionCertificatePdf(input: {
  recipientName: string;
  courseTitle: string;
  certificateCode: string;
  issuedDate: Date;
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // Landscape A4
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Dark editorial background matching design system
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.043, 0.047, 0.055), // #0B0C0E
  });

  // Subtle hairline outer frame
  page.drawRectangle({
    x: 32,
    y: 32,
    width: width - 64,
    height: height - 64,
    borderColor: rgb(0.23, 0.51, 0.96), // Cobalt accent
    borderWidth: 1.5,
  });

  page.drawRectangle({
    x: 42,
    y: 42,
    width: width - 84,
    height: height - 84,
    borderColor: rgb(0.22, 0.24, 0.28),
    borderWidth: 0.75,
  });

  // Top brand header
  page.drawText("IDKSTOCK  ·  FINTECH LEARNING LAB", {
    x: 72,
    y: height - 96,
    size: 11,
    font: fontBold,
    color: rgb(0.23, 0.51, 0.96),
  });

  page.drawText("Certificate of Completion", {
    x: 72,
    y: height - 148,
    size: 32,
    font: fontBold,
    color: rgb(0.96, 0.96, 0.97),
  });

  page.drawText("This confirms that", {
    x: 72,
    y: height - 208,
    size: 13,
    font: fontRegular,
    color: rgb(0.63, 0.65, 0.7),
  });

  page.drawText(input.recipientName, {
    x: 72,
    y: height - 252,
    size: 28,
    font: fontBold,
    color: rgb(0.96, 0.96, 0.97),
  });

  page.drawText("successfully completed the course and passed the mastery check for", {
    x: 72,
    y: height - 298,
    size: 13,
    font: fontRegular,
    color: rgb(0.63, 0.65, 0.7),
  });

  page.drawText(input.courseTitle, {
    x: 72,
    y: height - 336,
    size: 20,
    font: fontBold,
    color: rgb(0.23, 0.51, 0.96),
  });

  const dateText = input.issuedDate.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  page.drawText(`Issued on ${dateText}`, {
    x: 72,
    y: 112,
    size: 11,
    font: fontRegular,
    color: rgb(0.63, 0.65, 0.7),
  });

  page.drawText(`Verification ID: ${input.certificateCode}`, {
    x: 72,
    y: 92,
    size: 10,
    font: fontRegular,
    color: rgb(0.44, 0.47, 0.52),
  });

  page.drawText("Educational simulation only. Not investment advice.", {
    x: width - 320,
    y: 92,
    size: 10,
    font: fontRegular,
    color: rgb(0.44, 0.47, 0.52),
  });

  return pdfDoc.save();
}
