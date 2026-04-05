import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mock FHIR Data Store
const MOCK_FHIR_DATA = {
  patients: [
    {
      id: "p123",
      name: [{ family: "Smith", given: ["John"] }],
      birthDate: "1980-05-15",
      gender: "male",
      conditions: [
        { id: "c1", code: { text: "Type 2 Diabetes" }, onsetDateTime: "2015-01-10" },
        { id: "c2", code: { text: "Hypertension" }, onsetDateTime: "2018-03-22" }
      ],
      medications: [
        { id: "m1", code: { text: "Metformin 500mg" }, status: "active" },
        { id: "m2", code: { text: "Lisinopril 10mg" }, status: "active" }
      ],
      labs: [
        { id: "l1", code: { text: "HbA1c" }, valueQuantity: { value: 7.2, unit: "%" }, effectiveDateTime: "2026-03-01" },
        { id: "l2", code: { text: "Blood Pressure" }, valueQuantity: { value: 145, unit: "mmHg" }, effectiveDateTime: "2026-03-15" }
      ]
    }
  ]
};

// Mock User Profile
let userProfile = {
  name: "Dr. Tanoli",
  specialty: "Cardiologist",
  profilePicture: null as string | null
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- FHIR Token Validation Middleware ---
  const validateFhirToken = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing or invalid FHIR token" });
    }
    // In a real app, we would verify the JWT here.
    // For this mock, we just check if it exists.
    next();
  };

  // Apply validation to all /api routes
  app.use("/api", validateFhirToken);

  // --- Patient Management API ---
  app.get("/api/patients", (req, res) => {
    res.json(MOCK_FHIR_DATA.patients);
  });

  app.get("/api/patients/:id", (req, res) => {
    const { id } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === id);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    res.json(patient);
  });

  app.post("/api/patients", (req, res) => {
    const newPatient = {
      id: `p${Date.now()}`,
      conditions: [],
      medications: [],
      labs: [],
      ...req.body
    };
    MOCK_FHIR_DATA.patients.push(newPatient);
    res.status(201).json(newPatient);
  });

  app.put("/api/patients/:id", (req, res) => {
    const { id } = req.params;
    const index = MOCK_FHIR_DATA.patients.findIndex(p => p.id === id);
    if (index === -1) return res.status(404).json({ error: "Patient not found" });
    
    MOCK_FHIR_DATA.patients[index] = { ...MOCK_FHIR_DATA.patients[index], ...req.body };
    res.json(MOCK_FHIR_DATA.patients[index]);
  });

  app.delete("/api/patients/:id", (req, res) => {
    const { id } = req.params;
    const index = MOCK_FHIR_DATA.patients.findIndex(p => p.id === id);
    if (index === -1) return res.status(404).json({ error: "Patient not found" });
    
    const deletedPatient = MOCK_FHIR_DATA.patients.splice(index, 1);
    res.json(deletedPatient[0]);
  });

  // --- Condition Management API ---
  app.get("/api/patients/:patientId/conditions", (req, res) => {
    const { patientId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    res.json(patient.conditions);
  });

  app.post("/api/patients/:patientId/conditions", (req, res) => {
    const { patientId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const newCondition = {
      id: `c${Date.now()}`,
      ...req.body
    };
    patient.conditions.push(newCondition);
    res.status(201).json(newCondition);
  });

  app.put("/api/patients/:patientId/conditions/:conditionId", (req, res) => {
    const { patientId, conditionId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const index = patient.conditions.findIndex(c => c.id === conditionId);
    if (index === -1) return res.status(404).json({ error: "Condition not found" });
    
    patient.conditions[index] = { ...patient.conditions[index], ...req.body };
    res.json(patient.conditions[index]);
  });

  app.delete("/api/patients/:patientId/conditions/:conditionId", (req, res) => {
    const { patientId, conditionId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const index = patient.conditions.findIndex(c => c.id === conditionId);
    if (index === -1) return res.status(404).json({ error: "Condition not found" });
    
    const deletedCondition = patient.conditions.splice(index, 1);
    res.json(deletedCondition[0]);
  });

  // --- Medication Management API ---
  app.get("/api/patients/:patientId/medications", (req, res) => {
    const { patientId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    res.json(patient.medications);
  });

  app.post("/api/patients/:patientId/medications", (req, res) => {
    const { patientId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const newMedication = {
      id: `m${Date.now()}`,
      ...req.body
    };
    patient.medications.push(newMedication);
    res.status(201).json(newMedication);
  });

  app.put("/api/patients/:patientId/medications/:medicationId", (req, res) => {
    const { patientId, medicationId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const index = patient.medications.findIndex(m => m.id === medicationId);
    if (index === -1) return res.status(404).json({ error: "Medication not found" });
    
    patient.medications[index] = { ...patient.medications[index], ...req.body };
    res.json(patient.medications[index]);
  });

  app.delete("/api/patients/:patientId/medications/:medicationId", (req, res) => {
    const { patientId, medicationId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const index = patient.medications.findIndex(m => m.id === medicationId);
    if (index === -1) return res.status(404).json({ error: "Medication not found" });
    
    const deletedMedication = patient.medications.splice(index, 1);
    res.json(deletedMedication[0]);
  });

  // --- Lab Results Management API ---
  app.get("/api/patients/:patientId/labs", (req, res) => {
    const { patientId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    res.json(patient.labs);
  });

  app.post("/api/patients/:patientId/labs", (req, res) => {
    const { patientId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const newLab = {
      id: `l${Date.now()}`,
      ...req.body
    };
    patient.labs.push(newLab);
    res.status(201).json(newLab);
  });

  app.put("/api/patients/:patientId/labs/:labId", (req, res) => {
    const { patientId, labId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const index = patient.labs.findIndex(l => l.id === labId);
    if (index === -1) return res.status(404).json({ error: "Lab result not found" });
    
    patient.labs[index] = { ...patient.labs[index], ...req.body };
    res.json(patient.labs[index]);
  });

  app.delete("/api/patients/:patientId/labs/:labId", (req, res) => {
    const { patientId, labId } = req.params;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    
    const index = patient.labs.findIndex(l => l.id === labId);
    if (index === -1) return res.status(404).json({ error: "Lab result not found" });
    
    const deletedLab = patient.labs.splice(index, 1);
    res.json(deletedLab[0]);
  });

  // --- MCP-like API Tools ---

  // Tool: get_patient_summary
  app.get("/api/mcp/tools/get_patient_summary", (req, res) => {
    const patientId = req.query.patientId as string;
    const patient = MOCK_FHIR_DATA.patients.find(p => p.id === patientId);
    
    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }
    
    res.json({
      name: `${patient.name[0].given.join(" ")} ${patient.name[0].family}`,
      birthDate: patient.birthDate,
      conditions: patient.conditions.map(c => c.code.text),
      medications: patient.medications.map(m => m.code.text),
      latestLabs: patient.labs.map(l => `${l.code.text}: ${l.valueQuantity.value}${l.valueQuantity.unit}`)
    });
  });

  // Tool: check_drug_interactions (Simulated)
  app.post("/api/mcp/tools/check_drug_interactions", (req, res) => {
    const { medications } = req.body;
    // Simple mock logic
    const interactions = [];
    if (medications.includes("Metformin") && medications.includes("Lisinopril")) {
      interactions.push({
        severity: "low",
        description: "Metformin and Lisinopril can sometimes cause minor changes in blood sugar levels."
      });
    }
    res.json({ interactions });
  });

  // Tool: analyze_lab_results (Simulated)
  app.post("/api/mcp/tools/analyze_lab_results", (req, res) => {
    const { labs } = req.body;
    const analysis = labs.map((lab: any) => {
      if (lab.name === "HbA1c" && lab.value > 7.0) {
        return "HbA1c is above target (>7.0%). Consider adjusting diabetes management.";
      }
      if (lab.name === "Blood Pressure" && lab.value > 140) {
        return "Blood pressure is elevated (>140 mmHg). Monitor and consider titration of antihypertensives.";
      }
      return `${lab.name} is within normal range.`;
    });
    res.json({ analysis });
  });

  // --- User Profile API ---
  app.get("/api/user/profile", (req, res) => {
    res.json(userProfile);
  });

  app.post("/api/user/profile-picture", (req, res) => {
    const { profilePicture } = req.body;
    if (!profilePicture) return res.status(400).json({ error: "Missing profile picture data" });
    userProfile.profilePicture = profilePicture;
    res.json({ success: true, profilePicture: userProfile.profilePicture });
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
