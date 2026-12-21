import {
  Building2,
  Bus,
  Construction,
  Droplets,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Landmark,
  Lightbulb,
  Map,
  ShieldAlert,
  Trash2,
  Trees,
  Waves,
  Zap,
} from 'lucide-react';
import type { ComplaintCategoryId, Department } from '@/types';

/**
 * Shared Category & Department Icon Registry.
 * Exact same Lucide icons are reused across Citizen Portal, Officer Portal, and Super Admin Portal.
 */
export const CATEGORY_ICONS: Record<ComplaintCategoryId, typeof Construction> = {
  roads: Construction,
  drainage: Waves,
  garbage: Trash2,
  water: Droplets,
  electricity: Zap,
  streetlights: Lightbulb,
  public_health: HeartPulse,
  administration: Landmark,
  town_planning: Map,
  transportation: Bus,
  buildings: Building2,
  parks: Trees,
  public_service_accountability: ShieldAlert,
  education_welfare: GraduationCap,
  other: HelpCircle,
};

export const CATEGORY_COLOR_MAP: Record<ComplaintCategoryId, string> = {
  roads: '#176B43',
  drainage: '#0E7490',
  garbage: '#B45309',
  water: '#2563EB',
  electricity: '#CA8A04',
  streetlights: '#4F46E5',
  public_health: '#DC2626',
  administration: '#0E4F32',
  town_planning: '#0F766E',
  transportation: '#0F766E',
  buildings: '#475569',
  parks: '#15803D',
  public_service_accountability: '#0E4F32',
  education_welfare: '#1D4ED8',
  other: '#64748B',
};

/** Canonical mapping from department ID to primary category icon */
export const DEPARTMENT_PRIMARY_CATEGORY: Record<string, ComplaintCategoryId> = {
  'dept-roads': 'roads',
  'dept-drainage': 'drainage',
  'dept-sanitation': 'garbage',
  'dept-water': 'water',
  'dept-electricity': 'electricity',
  'dept-streetlights': 'streetlights',
  'dept-transport': 'transportation',
  'dept-infra': 'administration',
  'dept-parks': 'parks',
  'dept-health': 'public_health',
  'dept-planning': 'town_planning',
  'dept-public-service': 'public_service_accountability',
  'dept-education': 'education_welfare',
};

export function resolveDepartmentCategory(dept?: Pick<Department, 'id' | 'categories' | 'primaryCategory'> | null): ComplaintCategoryId {
  if (!dept) return 'other';
  if (dept.primaryCategory && CATEGORY_ICONS[dept.primaryCategory]) return dept.primaryCategory;
  if (DEPARTMENT_PRIMARY_CATEGORY[dept.id]) return DEPARTMENT_PRIMARY_CATEGORY[dept.id];
  if (dept.categories?.length && CATEGORY_ICONS[dept.categories[0]]) return dept.categories[0];
  return 'other';
}

export function getCategoryIcon(category: ComplaintCategoryId) {
  return CATEGORY_ICONS[category] ?? HelpCircle;
}

export function CategoryIcon({
  category,
  className,
  strokeWidth = 2,
}: {
  category: ComplaintCategoryId;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = CATEGORY_ICONS[category] ?? HelpCircle;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function DepartmentIcon({
  department,
  departmentId,
  className,
  strokeWidth = 2,
}: {
  department?: Pick<Department, 'id' | 'categories' | 'primaryCategory'> | null;
  departmentId?: string;
  className?: string;
  strokeWidth?: number;
}) {
  const cat = department
    ? resolveDepartmentCategory(department)
    : departmentId
      ? DEPARTMENT_PRIMARY_CATEGORY[departmentId] ?? 'other'
      : 'other';
  return <CategoryIcon category={cat} className={className} strokeWidth={strokeWidth} />;
}
