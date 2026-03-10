import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  const result = await parser.getText();
  await parser.destroy();
  return result.text;
}

export async function extractTextFromDOCX(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function extractText(
  buffer: Buffer,
  filename: string
): Promise<string> {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "pdf") {
    return extractTextFromPDF(buffer);
  } else if (ext === "docx" || ext === "doc") {
    return extractTextFromDOCX(buffer);
  }
  throw new Error(`Unsupported file type: .${ext}. Please upload PDF or DOCX.`);
}
