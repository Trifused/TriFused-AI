import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import * as crypto from "crypto";

export interface FingerprintMetadata {
  downloadId: string;
  userId: string;
  userEmail: string;
  purchaseId: string;
  productName: string;
  versionNumber: string;
  versionHash?: string;
  downloadedAt: string;
  platformIdentifier: string;
}

export async function fingerprintPdf(
  pdfBuffer: Buffer,
  metadata: FingerprintMetadata
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  const pages = pdfDoc.getPages();
  const maskedEmail = maskEmail(metadata.userEmail);
  const downloadDate = new Date(metadata.downloadedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const footerText = `Licensed to: ${maskedEmail} | Version ${metadata.versionNumber} | Downloaded: ${downloadDate}`;
  const copyrightText = `© TriFused Technology | Document ID: ${metadata.downloadId.substring(0, 8)}`;

  for (const page of pages) {
    const { width, height } = page.getSize();
    
    page.drawText(footerText, {
      x: 20,
      y: 15,
      size: 7,
      font: font,
      color: rgb(0.5, 0.5, 0.5),
    });
    
    page.drawText(copyrightText, {
      x: width - 220,
      y: 15,
      size: 7,
      font: font,
      color: rgb(0.5, 0.5, 0.5),
    });
  }

  const lastPageIndex = pages.length - 1;
  const lastPage = pages[lastPageIndex];
  const { width, height } = lastPage.getSize();

  const boxWidth = 400;
  const boxHeight = 120;
  const boxX = (width - boxWidth) / 2;
  const boxY = 40;

  lastPage.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxWidth,
    height: boxHeight,
    color: rgb(0.97, 0.97, 0.97),
    borderColor: rgb(0.8, 0.8, 0.8),
    borderWidth: 1,
  });

  const licenseLines = [
    { text: "Document License Information", bold: true },
    { text: `Product: ${metadata.productName}`, bold: false },
    { text: `Version: ${metadata.versionNumber}`, bold: false },
    { text: `Licensed to: ${maskedEmail}`, bold: false },
    { text: `Downloaded: ${downloadDate}`, bold: false },
    { text: `Document ID: ${metadata.downloadId}`, bold: false },
  ];

  let yOffset = boxY + boxHeight - 20;
  for (const line of licenseLines) {
    lastPage.drawText(line.text, {
      x: boxX + 15,
      y: yOffset,
      size: line.bold ? 10 : 9,
      font: line.bold ? fontBold : font,
      color: rgb(0.2, 0.2, 0.2),
    });
    yOffset -= 16;
  }

  pdfDoc.setTitle(metadata.productName);
  pdfDoc.setAuthor("TriFused Technology");
  pdfDoc.setSubject(`Version ${metadata.versionNumber}`);
  pdfDoc.setProducer("TriFused AI Platform");
  pdfDoc.setCreator("TriFused Digital Library");
  
  pdfDoc.setKeywords([
    `download_id:${metadata.downloadId}`,
    `user_id:${metadata.userId}`,
    `purchase_id:${metadata.purchaseId}`,
    `version:${metadata.versionNumber}`,
    `timestamp:${metadata.downloadedAt}`,
    `platform:${metadata.platformIdentifier}`,
    metadata.versionHash ? `hash:${metadata.versionHash}` : '',
  ].filter(Boolean));

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!domain) return email;
  
  const maskedLocal = localPart.length > 2 
    ? localPart[0] + '*'.repeat(localPart.length - 2) + localPart[localPart.length - 1]
    : localPart;
  
  return `${maskedLocal}@${domain}`;
}

export function generateDownloadId(): string {
  return crypto.randomUUID();
}

export function hashVersion(content: Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
}
