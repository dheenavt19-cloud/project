import { GoogleGenAI } from "@google/genai";

export interface AttendanceRecord {
  id?: string;
  name: string;
  percent: number;
  timestamp: any;
}

export async function generateAttendanceReport(records: AttendanceRecord[]) {
  // Initialize right before use to ensure latest key
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `
      Analyze the following student attendance data and provide a professional summary.
      Identify students with attendance below 75% and suggest interventions.
      Format the response in clear Markdown.
      
      Data:
      ${records.map(r => `- ${r.name}: ${r.percent}%`).join('\n')}
    `,
    config: {
      systemInstruction: "You are an expert academic advisor. Provide concise, actionable insights based on attendance data."
    }
  });

  return response.text;
}
