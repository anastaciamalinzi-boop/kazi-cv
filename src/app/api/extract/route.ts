// Receives an uploaded CV file (PDF, Word or text) and returns its plain text.
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";


const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "no_file" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "too_large" }, { status: 413 });

  const name = file.name.toLowerCase();
  const buf = new Uint8Array(await file.arrayBuffer());
  let text = "";

  try {
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      const pdf = await getDocumentProxy(buf);
      const out = await extractText(pdf, { mergePages: true });
      text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
    } else if (name.endsWith(".docx")) {
      const out = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
      text = out.value;
    } else if (name.endsWith(".txt")) {
      text = new TextDecoder().decode(buf);
    } else {
      return Response.json({ error: "unsupported" }, { status: 415 });
    }
  } catch (e) {
    console.error("extract failed", e);
    return Response.json({ error: "unreadable" }, { status: 422 });
  }

  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  // Scanned (photo) PDFs contain no text.
  if (text.length < 50) return Response.json({ error: "no_text" }, { status: 422 });
  return Response.json({ text: text.slice(0, 30000) });
}
