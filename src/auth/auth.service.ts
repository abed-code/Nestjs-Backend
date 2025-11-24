import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserService } from 'src/user/user.service';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/user/entities/user.entity';
import { ConfigService } from '@nestjs/config';
import { IsNull, Repository } from 'typeorm';
import { RefreshToken } from './entities/refresh-token.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { addDays } from 'date-fns/addDays';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private configService: ConfigService,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await argon2.verify(user.password, password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }

  async login(
    user: User,
    userAgent: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const payload = { email: user.email, sub: user.id, userAgent };
    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('REFRESH_JWT_SECRET'),
        expiresIn: this.configService.get('REFRESH_JWT_EXPIRES_IN'),
      }),
    ]);

    await this.createOrUpdateRefreshToken(user.id, refresh_token, userAgent);

    return { access_token, refresh_token };
  }

  async createOrUpdateRefreshToken(
    userId: string,
    refreshToken: string,
    userAgent: string,
  ) {
    const refreshTokenEntity = await this.refreshTokenRepository.findOne({
      where: { user: { id: userId }, userAgent },
    });

    const hashedRefreshToken = await argon2.hash(refreshToken);

    if (refreshTokenEntity) {
      refreshTokenEntity.hashedToken = hashedRefreshToken;
      refreshTokenEntity.expiresAt = addDays(new Date(), 7);
      return this.refreshTokenRepository.save(refreshTokenEntity);
    } else {
      const newRefreshTokenEntity = this.refreshTokenRepository.create({
        hashedToken: hashedRefreshToken,
        user: { id: userId },
        expiresAt: addDays(new Date(), 7),
        userAgent,
      });

      return this.refreshTokenRepository.save(newRefreshTokenEntity);
    }
  }

  async validateRefreshToken(
    userId: string,
    refreshToken: string,
    userAgent: string,
  ) {
    if (!refreshToken) {
      throw new ForbiddenException('No refresh token');
    }

    const user = await this.userService.findOne(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const refreshTokenEntity = await this.refreshTokenRepository.findOne({
      where: { user: { id: userId }, userAgent, revokedAt: IsNull() },
    });

    if (!refreshTokenEntity) {
      throw new UnauthorizedException('Refresh token not found');
    }

    const isRefreshTokenValid = await argon2.verify(
      refreshTokenEntity.hashedToken,
      refreshToken,
    );

    if (!isRefreshTokenValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (refreshTokenEntity.expiresAt < new Date()) {
      throw new UnauthorizedException('Expired refresh token');
    }

    return user;
  }

  async refreshToken(user: User, userAgent: string) {
    const payload = { email: user.email, sub: user.id, userAgent };
    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_SECRET') as string,
        expiresIn: this.configService.get('REFRESH_JWT_EXPIRES_IN'),
      }),
    ]);

    const refreshTokenEntity = await this.refreshTokenRepository.findOne({
      where: { user, userAgent },
    });

    if (!refreshTokenEntity) {
      throw new UnauthorizedException('Refresh token not found');
    }

    refreshTokenEntity.hashedToken = await argon2.hash(refresh_token);
    refreshTokenEntity.expiresAt = addDays(new Date(), 7);
    this.refreshTokenRepository.save(refreshTokenEntity);

    return { access_token, refresh_token };
  }

  logout(userId: string, userAgent: string) {
    return this.refreshTokenRepository.update(
      { user: { id: userId }, userAgent },
      { revokedAt: new Date() },
    );
  }
}
