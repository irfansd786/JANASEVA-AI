import type { SupportedLanguageCode } from '@/types';

export interface StaffNavLabels {
  // Officer
  officerPortal: string;
  officerDashboard: string;
  officerAssigned: string;
  officerComplaintDetails: string;
  officerMap: string;
  officerTasks: string;
  officerEscalations: string;
  officerEvidence: string;
  officerHistory: string;
  officerNotifications: string;
  officerProfile: string;
  searchPlaceholder: string;

  // Admin groups
  groupOverview: string;
  groupGrievance: string;
  groupAdministration: string;
  groupIntelligence: string;
  groupSystem: string;

  // Admin items & titles
  adminPortal: string;
  adminDashboard: string;
  adminAllComplaints: string;
  adminIncidents: string;
  adminLiveMap: string;
  adminEscalations: string;
  adminDepartments: string;
  adminDepartmentDetails: string;
  adminVerification: string;
  adminRecurring: string;
  adminAnalytics: string;
  adminFeedback: string;
  adminReports: string;
  adminSettings: string;

  // Common header/dropdown
  notifications: string;
  markAllRead: string;
  noNotifications: string;
  viewAllNotifications: string;
  viewProfile: string;
  editProfile: string;
  editProfileSettings: string;
  logout: string;
}

const LABELS: Record<SupportedLanguageCode, StaffNavLabels> = {
  en: {
    officerPortal: 'Officer Portal',
    officerDashboard: 'Dashboard',
    officerAssigned: 'Assigned Complaints',
    officerComplaintDetails: 'Complaint Details',
    officerMap: 'Incident Map',
    officerTasks: 'Department Tasks',
    officerEscalations: 'Escalations',
    officerEvidence: 'Evidence',
    officerHistory: 'History',
    officerNotifications: 'Notifications',
    officerProfile: 'Profile',
    searchPlaceholder: 'Search ID, village...',

    groupOverview: 'Overview',
    groupGrievance: 'Grievance Management',
    groupAdministration: 'Administration',
    groupIntelligence: 'Intelligence',
    groupSystem: 'System',

    adminPortal: 'Super Admin Portal',
    adminDashboard: 'Dashboard',
    adminAllComplaints: 'All Complaints',
    adminIncidents: 'Community Incidents',
    adminLiveMap: 'Live Incident Map',
    adminEscalations: 'Escalations',
    adminDepartments: 'Departments',
    adminDepartmentDetails: 'Department Details',
    adminVerification: 'Resolution Verification',
    adminRecurring: 'Recurring Issues',
    adminAnalytics: 'Performance Analytics',
    adminFeedback: 'Citizen Feedback',
    adminReports: 'Reports',
    adminSettings: 'Settings',

    notifications: 'Notifications',
    markAllRead: 'Mark all read',
    noNotifications: 'No notifications yet.',
    viewAllNotifications: 'View all notifications',
    viewProfile: 'View Profile',
    editProfile: 'Edit Profile',
    editProfileSettings: 'Edit Profile & Settings',
    logout: 'Logout',
  },
  te: {
    officerPortal: 'అధికారి పోర్టల్',
    officerDashboard: 'డ్యాష్‌బోర్డ్',
    officerAssigned: 'కేటాయించిన ఫిర్యాదులు',
    officerComplaintDetails: 'ఫిర్యాదు వివరాలు',
    officerMap: 'సంఘటనల మ్యాప్',
    officerTasks: 'శాఖ పనులు',
    officerEscalations: 'ఎస్కలేషన్లు',
    officerEvidence: 'ఆధారాలు',
    officerHistory: 'చరిత్ర',
    officerNotifications: 'నోటిఫికేషన్లు',
    officerProfile: 'ప్రొఫైల్',
    searchPlaceholder: 'ID, గ్రామం వెతకండి...',

    groupOverview: 'సమీక్ష',
    groupGrievance: 'ఫిర్యాదుల నిర్వహణ',
    groupAdministration: 'పరిపాలన',
    groupIntelligence: 'విశ్లేషణ',
    groupSystem: 'వ్యవస్థ',

    adminPortal: 'సూపర్ అడ్మిన్ పోర్టల్',
    adminDashboard: 'డ్యాష్‌బోర్డ్',
    adminAllComplaints: 'అన్ని ఫిర్యాదులు',
    adminIncidents: 'కమ్యూనిటీ సంఘటనలు',
    adminLiveMap: 'లైవ్ సంఘటనల మ్యాప్',
    adminEscalations: 'ఎస్కలేషన్లు',
    adminDepartments: 'శాఖలు',
    adminDepartmentDetails: 'శాఖ వివరాలు',
    adminVerification: 'పరిష్కార ధృవీకరణ',
    adminRecurring: 'పునరావృత సమస్యలు',
    adminAnalytics: 'పనితీరు విశ్లేషణ',
    adminFeedback: 'పౌర అభిప్రాయాలు',
    adminReports: 'నివేదికలు',
    adminSettings: 'సెట్టింగ్‌లు',

    notifications: 'నోటిఫికేషన్లు',
    markAllRead: 'అన్నీ చదివినట్లు గుర్తించు',
    noNotifications: 'ఇంకా నోటిఫికేషన్లు లేవు.',
    viewAllNotifications: 'అన్ని నోటిఫికేషన్లు చూడండి',
    viewProfile: 'ప్రొఫైల్ చూడండి',
    editProfile: 'ప్రొఫైల్ సవరించండి',
    editProfileSettings: 'ప్రొఫైల్ & సెట్టింగ్‌లు',
    logout: 'లాగ్అవుట్',
  },
  hi: {
    officerPortal: 'अधिकारी पोर्टल',
    officerDashboard: 'डैशबोर्ड',
    officerAssigned: 'सौंपी गई शिकायतें',
    officerComplaintDetails: 'शिकायत विवरण',
    officerMap: 'घटना मानचित्र',
    officerTasks: 'विभागीय कार्य',
    officerEscalations: 'एस्केलेशन',
    officerEvidence: 'प्रमाण',
    officerHistory: 'इतिहास',
    officerNotifications: 'सूचनाएँ',
    officerProfile: 'प्रोफ़ाइल',
    searchPlaceholder: 'ID, गाँव खोजें...',

    groupOverview: 'सारांश',
    groupGrievance: 'शिकायत प्रबंधन',
    groupAdministration: 'प्रशासन',
    groupIntelligence: 'विश्लेषण',
    groupSystem: 'सिस्टम',

    adminPortal: 'सुपर एडमिन पोर्टल',
    adminDashboard: 'डैशबोर्ड',
    adminAllComplaints: 'सभी शिकायतें',
    adminIncidents: 'सामुदायिक घटनाएँ',
    adminLiveMap: 'लाइव घटना मानचित्र',
    adminEscalations: 'एस्केलेशन',
    adminDepartments: 'विभाग',
    adminDepartmentDetails: 'विभाग विवरण',
    adminVerification: 'समाधान सत्यापन',
    adminRecurring: 'बार-बार आने वाली समस्याएँ',
    adminAnalytics: 'प्रदर्शन विश्लेषण',
    adminFeedback: 'नागरिक प्रतिक्रिया',
    adminReports: 'रिपोर्ट',
    adminSettings: 'सेटिंग्स',

    notifications: 'सूचनाएँ',
    markAllRead: 'सभी को पढ़ा हुआ चिह्नित करें',
    noNotifications: 'अभी कोई सूचना नहीं है।',
    viewAllNotifications: 'सभी सूचनाएँ देखें',
    viewProfile: 'प्रोफ़ाइल देखें',
    editProfile: 'प्रोफ़ाइल संपादित करें',
    editProfileSettings: 'प्रोफ़ाइल और सेटिंग्स',
    logout: 'लॉगआउट',
  },
};

export function getStaffLabels(lang: SupportedLanguageCode): StaffNavLabels {
  return LABELS[lang] ?? LABELS.en;
}
