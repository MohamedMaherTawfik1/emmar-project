import JSZip from 'jszip';
import { ReviewImportService } from '../review-import.service';
import { importPolicy } from '../policy';
describe('Excel archive limits',()=>{
 it('rejects compressed content that expands beyond the limit',async()=>{
  const original=process.env.REVIEW_IMPORT_POLICY, env=process.env.NODE_ENV;process.env.NODE_ENV='test';process.env.REVIEW_IMPORT_POLICY='local-oq12-v1';
  try{const zip=new JSZip();zip.file('xl/worksheets/sheet1.xml','A'.repeat(21*1024*1024));const buffer=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'});const service=new ReviewImportService({} as any);await expect((service as any).read({buffer,originalname:'bomb.xlsx'},importPolicy(),'hotel')).rejects.toThrow('Invalid or unsupported Excel file');}finally{if(original===undefined)delete process.env.REVIEW_IMPORT_POLICY;else process.env.REVIEW_IMPORT_POLICY=original;process.env.NODE_ENV=env;}
 },30000);
});
