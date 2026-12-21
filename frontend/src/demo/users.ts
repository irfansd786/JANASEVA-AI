import type { AdminUser, CitizenUser } from '@/types';

export interface APDistrictInfo {
  district: string;
  lat: number;
  lng: number;
  mandals: Array<{ name: string; villages: string[]; latOffset: number; lngOffset: number }>;
}

export const AP_LOCATIONS: APDistrictInfo[] = [
  {
    district: 'Guntur',
    lat: 16.3067,
    lng: 80.4365,
    mandals: [
      { name: 'Guntur East', villages: ['Kothapeta', 'Ward 12 - Pattabhipuram', 'Arundelpet'], latOffset: 0.008, lngOffset: 0.011 },
      { name: 'Tenali', villages: ['Ward 4 - Chenchupet', 'Ward 6 - Morrispet', 'Angalakuduru'], latOffset: -0.06, lngOffset: 0.14 },
      { name: 'Mangalagiri', villages: ['Ward 8 - Old Town', 'Atmakur', 'Chinakakani'], latOffset: 0.12, lngOffset: 0.12 },
    ],
  },
  {
    district: 'Vijayawada',
    lat: 16.5062,
    lng: 80.648,
    mandals: [
      { name: 'Vijayawada Central', villages: ['Ward 28 - Benz Circle', 'Governorpet', 'Suryaraopet'], latOffset: 0.005, lngOffset: -0.004 },
      { name: 'Patamata', villages: ['Auto Nagar', 'Kanakadurga Colony', 'Poranki'], latOffset: -0.012, lngOffset: 0.032 },
      { name: 'Gannavaram', villages: ['Kesarapalli', 'Buddhavaram'], latOffset: 0.04, lngOffset: 0.11 },
    ],
  },
  {
    district: 'Kakinada',
    lat: 16.9891,
    lng: 82.2475,
    mandals: [
      { name: 'Kakinada Urban', villages: ['Ward 14 - Bhanugudi', 'Sarpavaram', 'Gandhinagar'], latOffset: 0.01, lngOffset: 0.005 },
      { name: 'Samalkota', villages: ['Vetlapalem', 'Peddapuram Road'], latOffset: 0.06, lngOffset: -0.07 },
    ],
  },
  {
    district: 'Rajamahendravaram',
    lat: 17.0005,
    lng: 81.804,
    mandals: [
      { name: 'Rajahmundry Urban', villages: ['Danavaipeta', 'Prakasam Nagar', 'Morampudi'], latOffset: 0.007, lngOffset: 0.01 },
      { name: 'Dowleswaram', villages: ['Barrage Road', 'Bommuru'], latOffset: -0.04, lngOffset: -0.01 },
    ],
  },
  {
    district: 'Visakhapatnam',
    lat: 17.6868,
    lng: 83.2185,
    mandals: [
      { name: 'MVP Colony', villages: ['Sector 4', 'Lawson Bay', 'Seethammadhara'], latOffset: 0.04, lngOffset: 0.02 },
      { name: 'Gajuwaka', villages: ['Old Gajuwaka', 'Kurmannapalem', 'Pedagantyada'], latOffset: -0.02, lngOffset: -0.04 },
    ],
  },
  {
    district: 'Eluru',
    lat: 16.7107,
    lng: 81.0952,
    mandals: [
      { name: 'Eluru Urban', villages: ['Powerpet', 'Sanivarapupeta', 'Ashok Nagar'], latOffset: 0.006, lngOffset: -0.008 },
      { name: 'Bhimadole', villages: ['Gundugolanu', 'Agadallanka'], latOffset: 0.09, lngOffset: 0.14 },
    ],
  },
  {
    district: 'Nellore',
    lat: 14.4426,
    lng: 79.9865,
    mandals: [
      { name: 'Nellore Urban', villages: ['Ramakrishnapuram', 'Dargamitta', 'Stonehousepet'], latOffset: 0.005, lngOffset: 0.006 },
      { name: 'Kovur', villages: ['Inamadugu', 'Padugupadu'], latOffset: 0.045, lngOffset: 0.002 },
    ],
  },
  {
    district: 'Tirupati',
    lat: 13.6288,
    lng: 79.4192,
    mandals: [
      { name: 'Tirupati Urban', villages: ['Korlagunta', 'Balaji Colony', 'RC Road'], latOffset: 0.004, lngOffset: 0.009 },
      { name: 'Renigunta', villages: ['Tiruchanur', 'Karakambadi'], latOffset: 0.015, lngOffset: 0.08 },
    ],
  },
];

export const INITIAL_CITIZENS: CitizenUser[] = [
  {
    id: 'cit-01',
    role: 'citizen',
    fullName: 'Lakshmi Narayana Rao',
    mobile: '9000000001',
    language: 'te',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    mandal: 'Guntur East',
    villageOrCity: 'Kothapeta',
    active: true,
    createdAt: '2026-09-12T09:00:00.000Z',
  },
  {
    id: 'cit-02',
    role: 'citizen',
    fullName: 'Padmavathi Devi',
    mobile: '9000000002',
    language: 'te',
    state: 'Andhra Pradesh',
    district: 'Nellore',
    mandal: 'Nellore Urban',
    villageOrCity: 'Ramakrishnapuram',
    active: true,
    createdAt: '2026-09-20T10:30:00.000Z',
  },
  {
    id: 'cit-03',
    role: 'citizen',
    fullName: 'Srinivasulu Reddy',
    mobile: '9000000003',
    language: 'en',
    state: 'Andhra Pradesh',
    district: 'Vijayawada',
    mandal: 'Vijayawada Central',
    villageOrCity: 'Ward 28 - Benz Circle',
    active: true,
    createdAt: '2026-10-01T11:15:00.000Z',
  },
  {
    id: 'cit-04',
    role: 'citizen',
    fullName: 'Ananya Sharma',
    mobile: '9000000004',
    language: 'hi',
    state: 'Andhra Pradesh',
    district: 'Visakhapatnam',
    mandal: 'MVP Colony',
    villageOrCity: 'Sector 4',
    active: true,
    createdAt: '2026-10-05T08:45:00.000Z',
  },
  {
    id: 'cit-05',
    role: 'citizen',
    fullName: 'Venkata Subbaiah',
    mobile: '9000000005',
    language: 'te',
    state: 'Andhra Pradesh',
    district: 'Kakinada',
    mandal: 'Kakinada Urban',
    villageOrCity: 'Ward 14 - Bhanugudi',
    active: true,
    createdAt: '2026-10-12T14:00:00.000Z',
  },
  {
    id: 'cit-06',
    role: 'citizen',
    fullName: 'Meenakshi Sundaram',
    mobile: '9000000006',
    language: 'en',
    state: 'Andhra Pradesh',
    district: 'Tirupati',
    mandal: 'Tirupati Urban',
    villageOrCity: 'Korlagunta',
    active: true,
    createdAt: '2026-10-18T16:20:00.000Z',
  },
];

export const INITIAL_ADMINS: AdminUser[] = [
  {
    id: 'adm-01',
    role: 'admin',
    fullName: 'Dr. Kavitha Deshmukh',
    email: 'admin@janaseva.example',
    passwordDemo: 'Admin@123',
    designation: 'State Civic Grievance Director (Demo)',
    language: 'en',
    active: true,
    createdAt: '2026-08-01T08:00:00.000Z',
  },
];

export const DEMO_OTP = '123456';
