import { Body, Controller, Post, Get, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AllowChange, Public, Require } from '../../common/decorators/access.decorator';
import { LoginDto } from './dto/login.dto';
import { PasswordDto } from './dto/password.dto';
import { RefreshDto } from './dto/refresh.dto';
import { AuthService } from './auth.service';
@ApiTags('Auth') @Controller('auth') export class AuthController {
 constructor(private auth:AuthService) {}
 @Public() @Post('login') async login(@Body() dto:LoginDto,@Req() req:any) {return {data:await this.auth.login(dto)};}
 @Public() @Post('refresh') async refresh(@Body() dto:RefreshDto,@Req() req:any) {return {data:await this.auth.refresh(dto.refreshToken)};}
 @ApiBearerAuth() @AllowChange() @Require('self') @Get('me') async me(@Req() req:any) {return {data:await this.auth.profile(req.user)};}
 @ApiBearerAuth() @AllowChange() @Require('self') @Post('logout') async logout(@Req() req:any) {await this.auth.logout(req.user); return {data:{success:true}};}
 @ApiBearerAuth() @AllowChange() @Require('self') @Post('password') async password(@Req() req:any,@Body() dto:PasswordDto) {await this.auth.password(req.user,dto); return {data:{success:true}};}
}
