import { DataSource } from 'typeorm';
import { databaseOptions } from './data-source';
class UtcDataSource extends DataSource { async initialize(): Promise<this> { await super.initialize(); const pool=(this.driver as any).pool; pool.on('connection',(c:any)=>c.query("SET time_zone = '+00:00'")); await this.query("SET time_zone = '+00:00'"); return this; } }
export default new UtcDataSource(databaseOptions());
