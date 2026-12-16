/// <reference types="vite/client" />
export async function read(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error("Choose a file under 8 MB.");
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "txt") return file.text();
  const arrayBuffer = await file.arrayBuffer();
  if (ext === "docx")
    return (await (await import("mammoth")).extractRawText({ arrayBuffer }))
      .value;
  if (ext !== "pdf") throw Error("Use a PDF, DOCX or TXT file.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({ data: arrayBuffer });
  const doc = await task.promise;
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      pages.push(
        items.map((item) => ("str" in item ? item.str : "")).join(" "),
      );
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}
