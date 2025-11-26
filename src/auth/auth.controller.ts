import { Controller, Post, UseGuards, Request, Response } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { RefreshJwtAuthGuard } from './guards/refresh-jwt-auth.guard';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  isProduction() {
    return this.configService.get('NODE_ENV') === 'production';
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(@Request() req, @Response({ passthrough: true }) res) {
    const { access_token, refresh_token } = await this.authService.login(
      req.user,
      req.headers['user-agent'],
    );

    this.setCookie(res, access_token, refresh_token);

    return { access_token, refresh_token };
  }

  @UseGuards(RefreshJwtAuthGuard)
  @Post('refresh-token')
  async refreshToken(@Request() req, @Response({ passthrough: true }) res) {
    const { access_token, refresh_token } = await this.authService.refreshToken(
      req.user,
      req.headers['user-agent'],
    );

    this.setCookie(res, access_token, refresh_token);

    return { access_token, refresh_token };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@Request() req, @Response({ passthrough: true }) res) {
    const userAgent = req.headers['user-agent'];
    await this.authService.logout(req.user.id, userAgent);

    res.clearCookie('access_token');
    res.clearCookie('refresh_token');

    return { message: 'Logged out successfully' };
  }

  setCookie(res, access_token: string, refresh_token: string) {
    res.cookie('access_token', access_token, {
      httpOnly: true,
      secure: this.isProduction(),
      maxAge: 1000 * 60 * 30, // 30 minutes
      sameSite: this.isProduction() ? 'strict' : 'lax',
      path: '/',
    });

    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: this.isProduction(),
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      sameSite: this.isProduction() ? 'strict' : 'lax',
      path: '/',
    });
  }
}
