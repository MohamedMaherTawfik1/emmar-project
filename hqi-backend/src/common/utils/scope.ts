import { Principal } from '../interfaces/principal';
export function hasHotel(p:Principal,id:string):boolean { return p.globalScope || p.hotelIds.includes(id); }
export function canAccessDepartment(p:Principal,id:string|null):boolean { return p.globalScope || (id !== null && p.departmentId === id); }
