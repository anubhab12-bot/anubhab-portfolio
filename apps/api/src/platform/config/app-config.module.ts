import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_CONFIG, validateAndBuildConfig } from './app-config';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: (raw) => {
        // Validate eagerly so the process fails fast on invalid config.
        validateAndBuildConfig(raw);
        return raw;
      },
    }),
  ],
  providers: [
    {
      provide: APP_CONFIG,
      useFactory: () => validateAndBuildConfig(process.env as Record<string, unknown>),
    },
  ],
  exports: [APP_CONFIG],
})
export class AppConfigModule {}
