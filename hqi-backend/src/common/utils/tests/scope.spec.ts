import { canAccessDepartment, hasHotel } from '../scope';
import { Principal } from '../../interfaces/principal';
const p:Principal={id:'u',name:'User',email:'u@example.com',sessionId:'s',roleId:'manager',departmentId:'d1',globalScope:false,hotelIds:['h1'],permissions:[],mustChange:false};
describe('tenant boundaries',()=>{it('denies unassigned hotels and departments',()=>{expect(hasHotel(p,'h1')).toBe(true);expect(hasHotel(p,'h2')).toBe(false);expect(canAccessDepartment(p,'d1')).toBe(true);expect(canAccessDepartment(p,null)).toBe(false);expect(canAccessDepartment(p,'d2')).toBe(false);});it('permits explicit global scope',()=>{expect(hasHotel({...p,globalScope:true},'h2')).toBe(true);expect(canAccessDepartment({...p,globalScope:true},null)).toBe(true);});});
