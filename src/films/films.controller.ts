import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { ApiObjectIdParam } from '../common/api-object-id-param.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { FilmResponseDto } from './dto/film-response.dto.js';
import { FilmsService } from './films.service.js';

// The controller stays thin: take the request, call the service,
// return what the service gives back. No business logic lives here.
@ApiTags('films')
@Controller('films')
export class FilmsController {
  constructor(private readonly filmsService: FilmsService) {}

  @Post()
  @ApiCreatedResponse({ type: FilmResponseDto, description: 'Film created' })
  @ApiBadRequestResponse({
    description: 'A field is missing or has the wrong type',
  })
  create(@Body() dto: CreateFilmDto): Promise<FilmResponseDto> {
    return this.filmsService.create(dto);
  }

  @Get()
  @ApiOkResponse({
    type: [FilmResponseDto],
    description: 'All films (empty array if none)',
  })
  findAll(): Promise<FilmResponseDto[]> {
    return this.filmsService.findAll();
  }

  // ParseObjectIdPipe checks that :id is a 24-hex-char ObjectId. If it isn't,
  // the client gets 400 right away and the database is never asked.
  @Get(':id')
  @ApiObjectIdParam('film')
  @ApiOkResponse({ type: FilmResponseDto })
  @ApiNotFoundResponse({ description: 'Film not found' })
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<FilmResponseDto> {
    return this.filmsService.findOne(id);
  }

  @Patch(':id')
  @ApiObjectIdParam('film', ['a field has the wrong type'])
  @ApiOkResponse({ type: FilmResponseDto, description: 'Updated film' })
  @ApiNotFoundResponse({ description: 'Film not found' })
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateFilmDto,
  ): Promise<FilmResponseDto> {
    return this.filmsService.update(id, dto);
  }

  @Delete(':id')
  @ApiObjectIdParam('film')
  @HttpCode(HttpStatus.NO_CONTENT) // 204 instead of the default 200
  @ApiNoContentResponse({ description: 'Film deleted' })
  @ApiNotFoundResponse({ description: 'Film not found' })
  @ApiConflictResponse({ description: 'At least one showing uses this film' })
  // Must RETURN the promise: without it Nest would answer 204 before the
  // database replies, and a 404/409 thrown later would be lost.
  remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    return this.filmsService.remove(id);
  }
}
