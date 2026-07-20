/**
 * Conversation export (bonus): TXT, Markdown, and PDF.
 *
 * PDF is generated client-side with jsPDF — readable text with speaker
 * labels and word-wrapping, not a full markdown-to-PDF render. Reproducing
 * tables/code-block styling in the PDF would need an HTML-to-canvas
 * pipeline; out of scope for what this feature needs to do.
 */

function speakerLabel(role) {
  return role === "user" ? "You" : "Nova AI";
}

function buildFilename(sessionId, ext) {
  const shortId = sessionId ? sessionId.slice(0, 8) : "chat";
  const date = new Date().toISOString().slice(0, 10);
  return `nova-support-${shortId}-${date}.${ext}`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportAsTxt(messages, sessionId) {
  const text = messages
    .map((m) => `${speakerLabel(m.role)}: ${m.content}`)
    .join("\n\n");
  triggerDownload(new Blob([text], { type: "text/plain" }), buildFilename(sessionId, "txt"));
}

export function exportAsMarkdown(messages, sessionId) {
  const header = `# Nova Support Conversation\n\n_Exported ${new Date().toLocaleString()}_\n\n---\n`;
  const body = messages
    .map((m) => `**${speakerLabel(m.role)}:**\n\n${m.content}`)
    .join("\n\n---\n\n");
  const text = `${header}\n${body}\n`;
  triggerDownload(new Blob([text], { type: "text/markdown" }), buildFilename(sessionId, "md"));
}

export async function exportAsPdf(messages, sessionId) {
  // Dynamic import — jsPDF is only loaded when someone actually exports a
  // PDF, instead of adding it to every page's initial bundle.
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const marginX = 48;
  const marginTop = 56;
  const marginBottom = 56;
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - marginX * 2;

  let y = marginTop;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Nova Support Conversation", marginX, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`Exported ${new Date().toLocaleString()}`, marginX, y);
  doc.setTextColor(0);
  y += 24;

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > pageHeight - marginBottom) {
      doc.addPage();
      y = marginTop;
    }
  };

  for (const m of messages) {
    const label = speakerLabel(m.role);
    ensureSpace(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(m.role === "user" ? 60 : 79);
    doc.text(label, marginX, y);
    doc.setTextColor(0);
    y += 14;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    // Strip the lightest markdown noise so plain text reads cleanly.
    const plain = (m.content || "")
      .replace(/[*_`#]/g, "")
      .replace(/\n{2,}/g, "\n");
    const lines = doc.splitTextToSize(plain, contentWidth);

    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, marginX, y);
      y += 14;
    }
    y += 10; // gap between messages
  }

  doc.save(buildFilename(sessionId, "pdf"));
}

export async function exportConversation(format, messages, sessionId) {
  if (!messages?.length) return;
  if (format === "txt") return exportAsTxt(messages, sessionId);
  if (format === "md") return exportAsMarkdown(messages, sessionId);
  if (format === "pdf") return exportAsPdf(messages, sessionId);
  throw new Error(`Unknown export format: ${format}`);
}
