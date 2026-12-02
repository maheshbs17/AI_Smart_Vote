import { create } from "zustand";

export interface DemoCitizen {
  id: string;
  name: string;
  reviewed: boolean;
  cameraConsent: boolean;
  captures: { face: boolean; iris: boolean };
  completedElectionIds: string[];
}

export interface DemoElection {
  id: string;
  title: string;
  status: "planned" | "open" | "closed";
}

interface DemoNomination {
  electionId: string;
  status: "submitted" | "approved" | "rejected";
}

interface DemoIncident {
  id: number;
  status: "open" | "resolved";
}

interface DemoActivity {
  id: number;
  role: string;
  action: string;
}

interface DemoData {
  citizens: DemoCitizen[];
  activeCitizenId: string;
  elections: DemoElection[];
  nominationByElection: DemoNomination[];
  incidents: DemoIncident[];
  activity: DemoActivity[];
}

interface DemoStore extends DemoData {
  addCitizen: (role: string) => void;
  reviewCitizen: (id: string, role: string) => void;
  selectCitizen: (id: string) => void;
  acknowledgeCamera: () => void;
  recordCapture: (modality: "face" | "iris") => void;
  clearCameraPractice: () => void;
  addElection: (role: string) => void;
  advanceElection: (id: string, role: string) => void;
  finishBallotPractice: (electionId: string) => void;
  submitNomination: (electionId: string) => void;
  reviewNomination: (electionId: string, status: "approved" | "rejected", role: string) => void;
  recordAssistance: (citizenId: string) => void;
  reportIncident: () => void;
  resolveIncident: (id: number) => void;
  reset: () => void;
}

function makeCitizen(id: string, name: string): DemoCitizen {
  return { id, name, reviewed: false, cameraConsent: false, captures: { face: false, iris: false }, completedElectionIds: [] };
}

function initialData(): DemoData {
  return {
    citizens: [makeCitizen("demo-citizen", "Demo Citizen")],
    activeCitizenId: "demo-citizen",
    elections: [{ id: "practice-1", title: "Campus Practice Election", status: "open" }],
    nominationByElection: [],
    incidents: [],
    activity: [],
  };
}

function log(state: DemoData, role: string, action: string): DemoActivity[] {
  return [{ id: (state.activity[0]?.id ?? 0) + 1, role, action }, ...state.activity];
}

function updateActiveCitizen(state: DemoData, update: (citizen: DemoCitizen) => DemoCitizen) {
  return state.citizens.map((citizen) => citizen.id === state.activeCitizenId ? update(citizen) : citizen);
}

export function activeDemoCitizen(state: DemoData): DemoCitizen | undefined {
  return state.citizens.find((citizen) => citizen.id === state.activeCitizenId);
}

export const useDemoStore = create<DemoStore>((set) => ({
  ...initialData(),
  addCitizen: (role) => set((state) => {
    const number = state.citizens.length;
    return {
      citizens: [...state.citizens, makeCitizen(`demo-citizen-${number}`, `Demo Citizen ${number}`)],
      activity: log(state, role, "Added a sample citizen to the demo roll"),
    };
  }),
  reviewCitizen: (id, role) => set((state) => {
    if (!state.citizens.some((citizen) => citizen.id === id && !citizen.reviewed)) return state;
    return {
      citizens: state.citizens.map((citizen) => citizen.id === id ? { ...citizen, reviewed: true } : citizen),
      activity: log(state, role, "Completed a sample electoral-roll review"),
    };
  }),
  selectCitizen: (id) => set((state) => state.citizens.some((citizen) => citizen.id === id) ? { activeCitizenId: id } : state),
  acknowledgeCamera: () => set((state) => ({
    citizens: updateActiveCitizen(state, (citizen) => ({ ...citizen, cameraConsent: true })),
  })),
  recordCapture: (modality) => set((state) => ({
    citizens: updateActiveCitizen(state, (citizen) => citizen.cameraConsent ?
      { ...citizen, captures: { ...citizen.captures, [modality]: true } } : citizen),
  })),
  clearCameraPractice: () => set((state) => ({
    citizens: updateActiveCitizen(state, (citizen) => ({
      ...citizen, cameraConsent: false, captures: { face: false, iris: false },
    })),
  })),
  addElection: (role) => set((state) => {
    const number = state.elections.length + 1;
    return {
      elections: [...state.elections, { id: `practice-${number}`, title: `Practice Election ${number}`, status: "planned" }],
      activity: log(state, role, "Created a practice election"),
    };
  }),
  advanceElection: (id, role) => set((state) => {
    const election = state.elections.find((entry) => entry.id === id);
    if (!election || election.status === "closed") return state;
    const status = election.status === "planned" ? "open" : "closed";
    return {
      elections: state.elections.map((entry) => entry.id === id ? { ...entry, status } : entry),
      activity: log(state, role, `${status === "open" ? "Opened" : "Closed"} a practice election`),
    };
  }),
  finishBallotPractice: (electionId) => set((state) => {
    if (!state.elections.some((election) => election.id === electionId && election.status === "open")) return state;
    return {
      citizens: updateActiveCitizen(state, (citizen) => citizen.completedElectionIds.includes(electionId) ? citizen :
        { ...citizen, completedElectionIds: [...citizen.completedElectionIds, electionId] }),
    };
  }),
  submitNomination: (electionId) => set((state) => {
    if (!state.elections.some((entry) => entry.id === electionId && entry.status === "planned") ||
      state.nominationByElection.some((entry) => entry.electionId === electionId)) return state;
    return {
      nominationByElection: [...state.nominationByElection, { electionId, status: "submitted" }],
      activity: log(state, "Candidate", "Submitted a practice nomination"),
    };
  }),
  reviewNomination: (electionId, status, role) => set((state) => {
    if (!state.elections.some((entry) => entry.id === electionId && entry.status === "planned") ||
      !state.nominationByElection.some((entry) => entry.electionId === electionId && entry.status === "submitted")) return state;
    return {
      nominationByElection: state.nominationByElection.map((entry) => entry.electionId === electionId ? { ...entry, status } : entry),
      activity: log(state, role, `${status === "approved" ? "Approved" : "Rejected"} a practice nomination`),
    };
  }),
  recordAssistance: (citizenId) => set((state) => state.citizens.some((citizen) => citizen.id === citizenId) ?
    { activity: log(state, "Polling Officer", "Practiced recording a voter assistance request") } : state),
  reportIncident: () => set((state) => ({
    incidents: [...state.incidents, { id: state.incidents.length + 1, status: "open" }],
    activity: log(state, "Polling Officer", "Filed a practice station incident"),
  })),
  resolveIncident: (id) => set((state) => {
    if (!state.incidents.some((entry) => entry.id === id && entry.status === "open")) return state;
    return {
      incidents: state.incidents.map((entry) => entry.id === id ? { ...entry, status: "resolved" } : entry),
      activity: log(state, "Security Officer", "Resolved a practice station incident"),
    };
  }),
  reset: () => set(initialData()),
}));
