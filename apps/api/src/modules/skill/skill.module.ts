import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminSkillController, PublicSkillController } from './skill.controller';
import { Skill, SkillSchema } from './skill.schema';
import { SkillService } from './skill.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Skill.name, schema: SkillSchema }])],
  controllers: [PublicSkillController, AdminSkillController],
  providers: [SkillService],
  exports: [SkillService],
})
export class SkillModule {}
