import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import type { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from '../users/dto/login-user.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';


@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) { }

  @Get()
  hello() {
    console.log(process.env.JWT_SECRET);
    return 'Auth Module';
  }

  @Post('register')
  register(@Body() dto: CreateUserDto) {
    return this.authService.register(dto);
  }


  @Post('login')
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
  @ApiBearerAuth()
  
  @UseGuards(AuthGuard("jwt"))
  @Get("guard")
  protectedRoute() {
    return 'Auth Module';
  }

}
