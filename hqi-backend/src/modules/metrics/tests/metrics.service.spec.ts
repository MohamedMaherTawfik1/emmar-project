import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { MetricsService } from '../metrics.service';
import { Principal } from '../../../common/interfaces/principal';
const p:Principal={id:'u',name:'A',email:'a@example.test',sessionId:'s',roleId:'viewer',departmentId:'d',globalScope:false,hotelIds:['h1'],permissions:['self'],mustChange:false};
describe('metrics access',()=>{
 it('denies users without any source permission',async()=>{const db={query:jest.fn()},service=new MetricsService(db as any);await expect(service.get(p,{})).rejects.toBeInstanceOf(ForbiddenException);expect(db.query).not.toHaveBeenCalled();});
 it('denies source readers without reporting capability',async()=>{const db={query:jest.fn()},service=new MetricsService(db as any);await expect(service.get({...p,permissions:['self','reviews.read']},{})).rejects.toBeInstanceOf(ForbiddenException);expect(db.query).not.toHaveBeenCalled();});
 it('rejects a different hotel and invalid dates before querying',async()=>{const db={query:jest.fn()},service=new MetricsService(db as any),reader={...p,permissions:['self','metrics.read','reviews.read']};await expect(service.get(reader,{hotelId:'h2'})).rejects.toBeInstanceOf(NotFoundException);await expect(service.get(reader,{from:'2026-02-31',to:'2026-03-01'})).rejects.toBeInstanceOf(BadRequestException);expect(db.query).not.toHaveBeenCalled();});
});
