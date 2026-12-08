import 'reflect-metadata';
import {TrainingPlanController} from '../training-plan.controller';
describe('training plan route authorization',()=>{it.each([['list','training.plan.read'],['get','training.plan.read'],['create','training.plan.manage'],['update','training.plan.manage'],['publish','training.plan.manage'],['cancel','training.plan.manage']] as const)('%s requires %s',(method,permission)=>{expect(Reflect.getMetadata('permission',TrainingPlanController.prototype[method])).toBe(permission);});});
