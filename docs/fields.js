"use strict";
// The ten fields, in the order they appear everywhere: widest public interest first. To reorder them, move the lines. Colours are in style.css as --c-<id>. News is in data/<id>.json.
// area = the last column in the list; areas = its possible values, as stored in each item's "stage". tag = a topic with its own button and address, such as #engineering/manufacturing.
const FIELDS = {
  biology: { name: "Biology", area: "Area", areas: { drugs: "Drug discovery", proteins: "Proteins", genomes: "Genomics", cells: "Cells", neuro: "Neurotech", diagnosis: "Diagnosis", care: "Patient care" } },
  cyber: { name: "Cybersecurity", area: "Area", areas: { attacks: "Attacks", breaches: "Data breaches", flaws: "Vulnerabilities", outages: "Outages", encryption: "Encryption", crypto: "Cryptocurrency", ai: "AI and security", defence: "Defence" } },
  finance: { name: "Finance", area: "Area", areas: { markets: "Markets", banking: "Banking", payments: "Payments", insurance: "Insurance", accounting: "Accounting" } },
  safety: { name: "Safety and policy", area: "Area", areas: { evals: "Evaluations", alignment: "Alignment", misuse: "Misuse", incidents: "Incidents", labs: "Lab commitments", governance: "Governance" } },
  general: { name: "AI research", area: "Area", areas: { models: "Models", training: "Training", agents: "Agents", evals: "Evaluation", compute: "Compute" } },
  robotics: { name: "Robotics", area: "Area", areas: { humanoids: "Humanoids", hands: "Manipulation", learning: "Robot learning", vehicles: "Vehicles", drones: "Drones", service: "Service robots" } },
  science: { name: "Science", area: "Area", areas: { labs: "Autonomous labs", maths: "Mathematics", physics: "Physics", chemistry: "Chemistry", earth: "Climate", method: "Research itself" } },
  software: { name: "Software", area: "Area", areas: { agents: "Coding agents", models: "Models", review: "Code quality", infra: "Infrastructure", work: "Developer work" } },
  law: { name: "Law", area: "Area", areas: { contracts: "Contracts", research: "Legal research", courts: "Courts", copyright: "Copyright", firms: "Law firms", access: "Legal help" } },
  engineering: { name: "Engineering", tag: "manufacturing", area: "Stage", areas: { concept: "Concept", cad: "CAD", sim: "Simulation", electronics: "Electronics", materials: "Materials", process: "Process planning", production: "Production", inspect: "Inspection", build: "Construction", endtoend: "End to end" } },
};
const IDS = Object.keys(FIELDS);
// Laws and rules, on the Safety and policy page. The first four are the steps a law goes through.
const STEPS = { proposed: "Proposed", progress: "In progress", passed: "Passed", force: "In force" };
const STATUS = { force: "In force", passed: "Passed", progress: "In progress", proposed: "Proposed", blocked: "Blocked" };
