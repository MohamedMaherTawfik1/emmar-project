/** Explicit Phase 01A read access for quality and hotel managers.
 * Other capabilities remain subject to their separately configured grants. */
export const REPORTING_HOTEL_READ = ['hotels.read','complaints.read','inspections.read','walks.read','capa.read','reviews.read','metrics.read','reports.read'] as const;
export const MANAGER_ALLOWED_PERMISSIONS:readonly string[] = ['self', ...REPORTING_HOTEL_READ];
