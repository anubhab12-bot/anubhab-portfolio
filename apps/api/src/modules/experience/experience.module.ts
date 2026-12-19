import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminExperienceController, PublicExperienceController } from './experience.controller';
import { Experience, ExperienceSchema } from './experience.schema';
import { ExperienceService } from './experience.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Experience.name, schema: ExperienceSchema }])],
  controllers: [PublicExperienceController, AdminExperienceController],
  providers: [ExperienceService],
  exports: [ExperienceService],
})
export class ExperienceModule {}
