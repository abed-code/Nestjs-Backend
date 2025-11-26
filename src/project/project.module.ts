import { Module } from '@nestjs/common';
import { ProjectService } from './project.service';
import { ProjectController } from './project.controller';
import { Project } from './entities/project.entity';
import { User } from 'src/user/entities/user.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Model } from 'src/models/entities/model.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Project, Model])],
  controllers: [ProjectController],
  providers: [ProjectService],
})
export class ProjectModule {}
