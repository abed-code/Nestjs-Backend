import { Injectable } from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './entities/project.entity';

@Injectable()
export class ProjectService {
  constructor(
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
  ) {}

  async create(createProjectDto: CreateProjectDto, userId: string) {
    const project = this.projectRepository.create({
      ...createProjectDto,
      userId,
    });
    return this.projectRepository.save(project);
  }

  findAll() {
    return this.projectRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  findOne(id: string) {
    return this.projectRepository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.models', 'model')
      .where('project.id = :id', { id })
      .select([
        'project.id',
        'project.name',
        'model.id',
        'model.name',
        'model.type',
      ])
      .getOne();
  }

  async findOneBySlug(slug: string) {
    return this.projectRepository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.models', 'model')
      .where('project.slug = :slug', { slug })
      .select([
        'project.id',
        'project.name',
        'project.slug',
        'model.id',
        'model.name',
        'model.type',
      ])
      .getOne();
  }

  async update(id: string, updateProjectDto: UpdateProjectDto) {
    await this.projectRepository.update(id, updateProjectDto);
    const updated = await this.projectRepository.findOne({ where: { id } });
    return updated;
  }

  remove(id: string) {
    return this.projectRepository.delete(id);
  }
}
