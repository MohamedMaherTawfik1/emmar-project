import { Body, Controller, HttpException, Post, Get, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AllowChange, Public, Require } from '../../common/decorators/access.decorator';
import { LoginDto } from './dto/login.dto';
import { PasswordDto } from './dto/password.dto';
import { RefreshDto } from './dto/refresh.dto';
import { AuthService } from './auth.service';
const attempts=new Map<string,{count:number,until:number}>();
function throttle(ip:string) {const now=Date.now(); if(attempts.size>10000) for(const [key,v] of attempts) if(v.until<=now) attempts.delete(key); const entry=attempts.get(ip); if(!entry || entry.until<=now) {attempts.set(ip,{count:1,until:now+60000});return;} if(++entry.count>10) throw new HttpException('Too many requests',429);}
@ApiTags('Auth') @Controller('auth') export class AuthController {
 constructor(private auth:AuthService) {}
 @Public() @Post('login') async login(@Body() dto:LoginDto,@Req() req:any) {throttle(req.ip); return {data:await this.auth.login(dto)};}
 @Public() @Post('refresh') async refresh(@Body() dto:RefreshDto,@Req() req:any) {throttle(req.ip); return {data:await this.auth.refresh(dto.refreshToken)};}
 @ApiBearerAuth() @AllowChange() @Require('self') @Get('me') me(@Req() req:any) {return {data:req.user};}
 @ApiBearerAuth() @AllowChange() @Require('self') @Post('logout') async logout(@Req() req:any) {await this.auth.logout(req.user); return {data:{success:true}};}
 @ApiBearerAuth() @AllowChange() @Require('self') @Post('password') async password(@Req() req:any,@Body() dto:PasswordDto) {await this.auth.password(req.user,dto); return {data:{success:true}};}
}
