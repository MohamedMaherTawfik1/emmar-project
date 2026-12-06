import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { databaseOptions, initializeUtc } from './data-source';
@Module({imports:[TypeOrmModule.forRootAsync({useFactory:()=>databaseOptions(),dataSourceFactory:async options=>initializeUtc(new DataSource(options!))})]})
export class DatabaseModule {}
