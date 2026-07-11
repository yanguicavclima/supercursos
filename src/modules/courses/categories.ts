export const COURSE_CATEGORIES = [
  "Língua Portuguesa",
  "Legislação Educacional",
  "BNCC",
  "Psicologia Educacional",
  "Gestão escolar",
  "Redação",
] as const;

export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export function isCourseCategory(value: string): value is CourseCategory {
  return (COURSE_CATEGORIES as readonly string[]).includes(value);
}
