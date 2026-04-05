import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY as string;
const ai = new GoogleGenAI({ apiKey });

// Define tools (MCP-like) as FunctionDeclarations for Gemini
const getPatientSummary: FunctionDeclaration = {
  name: "get_patient_summary",
  description: "Fetches a summary of patient data including conditions, medications, and labs.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      patientId: {
        type: Type.STRING,
        description: "The unique ID of the patient (e.g., 'p123').",
      },
    },
    required: ["patientId"],
  },
};

const checkDrugInteractions: FunctionDeclaration = {
  name: "check_drug_interactions",
  description: "Checks for potential interactions between a list of medications.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      medications: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "A list of medication names.",
      },
    },
    required: ["medications"],
  },
};

const analyzeLabResults: FunctionDeclaration = {
  name: "analyze_lab_results",
  description: "Analyzes lab results and provides clinical insights.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      labs: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            value: { type: Type.NUMBER },
            unit: { type: Type.STRING },
          },
          required: ["name", "value"],
        },
      },
    },
    required: ["labs"],
  },
};

export const chat = ai.chats.create({
  model: "gemini-3.1-pro-preview",
  config: {
    systemInstruction: `You are a highly intelligent Healthcare AI Assistant. 
    Your goal is to assist clinicians by providing patient summaries, analyzing lab results, and checking drug interactions.
    You have access to a set of tools that simulate an MCP server.
    Always prioritize patient safety and provide evidence-based insights.
    When you receive a patient ID, use get_patient_summary first.
    If you see medications, check for interactions.
    If you see lab results, analyze them.
    Maintain a professional, clinical tone.`,
    tools: [{ functionDeclarations: [getPatientSummary, checkDrugInteractions, analyzeLabResults] }],
  },
});

export async function callTool(name: string, args: any, token: string) {
  let finalUrl = `/api/mcp/tools/${name}`;
  let options: RequestInit = {
    method: name === "get_patient_summary" ? "GET" : "POST",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
  };

  if (name === "get_patient_summary") {
    finalUrl += `?patientId=${args.patientId}`;
  } else {
    options.body = JSON.stringify(args);
  }

  const res = await fetch(finalUrl, options);
  return await res.json();
}
