import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './platform/config/app-config.module';
import { APP_CONFIG, type AppConfig } from './platform/config/app-config';
import { CorrelationIdMiddleware } from './platform/security/correlation-id.middleware';
import { NoSqlSanitizeMiddleware } from './platform/security/nosql-sanitize.middleware';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AssetModule } from './modules/asset/asset.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { PortfolioModule } from './modules/portfolio/portfolio.module';
import { SiteSettingsModule } from './modules/site-settings/site-settings.module';

@Module({
  imports: [
    AppConfigModule,
    MongooseModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        uri: config.mongodbUri,
        serverSelectionTimeoutMS: 5000,
        autoIndex: !config.isProduction,
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: () => ({
        throttlers: [
          {
            ttl: 60000,
            limit: 120,
          },
        ],
      }),
    }),
    AuditLogModule,
    AssetModule,
    SiteSettingsModule,
    AuthModule,
    PortfolioModule,
    AnalyticsModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware, NoSqlSanitizeMiddleware).forRoutes('*');
  }
}
