import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { Model } from './entities/model.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class ModelsService {
  constructor(
    @InjectRepository(Model)
    private modelRepository: Repository<Model>,
  ) {}

  create(createModelDto: CreateModelDto) {
    const model = this.modelRepository.create({
      ...createModelDto,
      project: { id: createModelDto.projectId },
    });
    return this.modelRepository.save(model);
  }

  findAll() {
    return this.modelRepository.find();
  }

  async findOne(id: string) {
    const model = await this.modelRepository.findOne({
      where: { id },
    });

    if (!model) {
      throw new NotFoundException('Model not found');
    }

    return model;
  }

  async update(id: string, updateModelDto: UpdateModelDto) {
    await this.modelRepository.update(id, updateModelDto);
    const updated = await this.modelRepository.findOne({ where: { id } });
    return updated;
  }

  remove(id: string) {
    return this.modelRepository.delete(id);
  }
}
