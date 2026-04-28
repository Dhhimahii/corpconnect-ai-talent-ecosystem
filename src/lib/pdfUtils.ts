import * as pdfjsLib from 'pdfjs-dist';

// Use unpkg which is often more reliable for specific versions
// The version should match the one in package.json exactly
const version = '5.4.624'; 
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.mjs`;

export async function extractTextFromPDF(file: File): Promise<string> {
  try {
    console.log("Starting PDF extraction for:", file.name);
    const arrayBuffer = await file.arrayBuffer();
    
    const loadingTask = pdfjsLib.getDocument({ 
      data: arrayBuffer,
      useSystemFonts: true,
      isEvalSupported: false,
    });
    
    const pdf = await loadingTask.promise;
    console.log(`PDF loaded: ${pdf.numPages} pages`);
    
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }

    if (!fullText.trim()) {
      throw new Error("The PDF seems to be empty or contains only images (OCR not supported).");
    }

    console.log("Extraction successful, text length:", fullText.length);
    return fullText;
  } catch (error: any) {
    console.error("Detailed PDF Extraction Error:", error);
    if (error.message?.includes("worker")) {
      throw new Error("PDF Worker failed to load. Please check your internet connection or try pasting the text manually.");
    }
    throw new Error(error.message || "Failed to extract text from PDF. Please ensure it's a valid PDF file.");
  }
}
