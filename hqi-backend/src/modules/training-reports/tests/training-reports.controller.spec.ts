import 'reflect-metadata';
import {TrainingReportsController} from '../training-reports.controller';
describe('training report permissions',()=>{it.each([['list','training.report.read'],['get','training.report.read'],['create','training.report.submit'],['upload','training.report.submit'],['evidence','training.report.read']] as const)('%s requires %s',(method,permission)=>expect(Reflect.getMetadata('permission',TrainingReportsController.prototype[method])).toBe(permission));});
