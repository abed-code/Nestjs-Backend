import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../auth.types';
import { AuthService } from '../auth.service';

@Injectable()
export class RefreshJwtStrategy extends PassportStrategy(
  Strategy,
  'refresh-jwt',
) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req) => {
          console.log('jwtFromRequest', req?.cookies?.refresh_token);
          return req?.cookies?.refresh_token;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('REFRESH_JWT_SECRET') as string,
      passReqToCallback: true,
    });
  }

  async validate(req, payload: JwtPayload) {
    console.log('validate', { payload });
    const refreshToken = req?.cookies?.refresh_token;
    const userAgent = req.headers['user-agent'];
    const user = await this.authService.validateRefreshToken(
      payload.sub,
      refreshToken,
      userAgent,
    );

    return { id: user.id, email: user.email, name: user.name };
  }
}
