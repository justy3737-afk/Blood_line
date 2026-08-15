export const mockDonors = [
  {
    id: "donor-1",
    name: "Alexander Wright",
    bloodGroup: "O+",
    age: 29,
    gender: "Male",
    location: "City Central Hospital Area",
    phone: "+1 (555) 019-2834",
    email: "alexander.w@example.com",
    lastDonationDate: "2026-05-10",
    status: "Eligible",
    donationsCount: 4
  },
  {
    id: "donor-2",
    name: "Elena Rostova",
    bloodGroup: "A-",
    age: 34,
    gender: "Female",
    location: "Northside Medical Center Clinic",
    phone: "+1 (555) 014-9988",
    email: "elena.ros@example.com",
    lastDonationDate: "2026-07-22",
    status: "Temporary Ineligible",
    donationsCount: 2
  },
  {
    id: "donor-3",
    name: "Marcus Vance",
    bloodGroup: "B+",
    age: 41,
    gender: "Male",
    location: "East End Community Clinic",
    phone: "+1 (555) 012-3456",
    email: "m.vance@example.com",
    lastDonationDate: "2026-02-15",
    status: "Eligible",
    donationsCount: 8
  },
  {
    id: "donor-4",
    name: "Sophia Chen",
    bloodGroup: "AB+",
    age: 26,
    gender: "Female",
    location: "City Central Hospital Area",
    phone: "+1 (555) 017-6543",
    email: "sophia.c@example.com",
    lastDonationDate: null,
    status: "Eligible",
    donationsCount: 0
  },
  {
    id: "donor-5",
    name: "David Kim",
    bloodGroup: "O-",
    age: 31,
    gender: "Male",
    location: "Westside General Hospital",
    phone: "+1 (555) 018-7711",
    email: "kim.david@example.com",
    lastDonationDate: "2026-04-01",
    status: "Eligible",
    donationsCount: 5
  },
  {
    id: "donor-6",
    name: "Sarah Jenkins",
    bloodGroup: "A+",
    age: 28,
    gender: "Female",
    location: "Northside Medical Center Clinic",
    phone: "+1 (555) 013-1122",
    email: "sarah.j@example.com",
    lastDonationDate: "2026-06-18",
    status: "Eligible",
    donationsCount: 3
  },
  {
    id: "donor-7",
    name: "Carlos Mendez",
    bloodGroup: "B-",
    age: 38,
    gender: "Male",
    location: "East End Community Clinic",
    phone: "+1 (555) 011-8899",
    email: "carlos.m@example.com",
    lastDonationDate: "2026-07-05",
    status: "Temporary Ineligible",
    donationsCount: 1
  },
  {
    id: "donor-8",
    name: "Amara Okoye",
    bloodGroup: "AB-",
    age: 30,
    gender: "Female",
    location: "Westside General Hospital",
    phone: "+1 (555) 019-3344",
    email: "amara.ok@example.com",
    lastDonationDate: null,
    status: "Eligible",
    donationsCount: 0
  }
];

export const mockRequests = [
  {
    id: "req-1",
    patientName: "Robert Miller",
    bloodGroup: "O-",
    units: 3,
    hospitalName: "City Central Hospital",
    location: "City Central Hospital Area",
    urgency: "Critical",
    phone: "+1 (555) 015-4422",
    requiredByDate: "2026-08-16",
    status: "Pending",
    notes: "Surgery scheduled. O-negative urgently required."
  },
  {
    id: "req-2",
    patientName: "Emily Watson",
    bloodGroup: "A+",
    units: 2,
    hospitalName: "Northside Medical Center",
    location: "Northside Medical Center Clinic",
    urgency: "Urgent",
    phone: "+1 (555) 016-5599",
    requiredByDate: "2026-08-18",
    status: "Pending",
    notes: "Post-accident recovery support."
  },
  {
    id: "req-3",
    patientName: "Jacob Davis",
    bloodGroup: "AB-",
    units: 1,
    hospitalName: "Westside General Hospital",
    location: "Westside General Hospital",
    urgency: "Normal",
    phone: "+1 (555) 017-2233",
    requiredByDate: "2026-08-22",
    status: "Fulfilled",
    notes: "Routine plasma exchange procedure."
  }
];

export const locations = [
  "City Central Hospital Area",
  "Northside Medical Center Clinic",
  "East End Community Clinic",
  "Westside General Hospital"
];

export const quizQuestions = [
  {
    id: "q1",
    text: "Are you feeling healthy, well, and active today?",
    expected: true,
    impact: "To donate, you must be in good general health at the time of donation.",
    category: "General Health"
  },
  {
    id: "q2",
    text: "Are you at least 17 years old (or 16 with parental consent)?",
    expected: true,
    impact: "Donors must meet the minimum age requirement of 17 (or 16 with signed parental consent in many regions).",
    category: "Age"
  },
  {
    id: "q3",
    text: "Do you weigh at least 110 lbs (50 kg)?",
    expected: true,
    impact: "For safety, donors must weigh at least 110 pounds to donate a full unit of blood safely.",
    category: "Weight"
  },
  {
    id: "q4",
    text: "Have you donated blood in the last 56 days (8 weeks)?",
    expected: false,
    impact: "Red blood cell donations require a minimum interval of 56 days between donations to allow replenishment.",
    category: "Frequency"
  },
  {
    id: "q5",
    text: "Are you currently taking antibiotics for an active infection?",
    expected: false,
    impact: "Active infections and ongoing courses of antibiotics temporary disqualify you from donating.",
    category: "Medication"
  },
  {
    id: "q6",
    text: "Have you traveled to a malaria-endemic country in the last 3 months?",
    expected: false,
    impact: "Travel to malaria-risk regions requires a deferral period to prevent transfusion-transmitted malaria.",
    category: "Travel"
  }
];
