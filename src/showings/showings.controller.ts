import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiObjectIdParam } from '../common/api-object-id-param.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { PaginatedShowingsDto } from './dto/paginated-showings.dto.js';
import { SeatStatusDto } from './dto/seat-status.dto.js';
import { ShowingResponseDto } from './dto/showing-response.dto.js';
import { ShowingViewDto } from './dto/showing-view.dto.js';
import { ShowingsQueryDto } from './dto/showings-query.dto.js';
import { ShowingsService } from './showings.service.js';

@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showingsService: ShowingsService) {}

  @Post()
  @ApiCreatedResponse({
    type: ShowingResponseDto,
    description:
      'Showing created. Its seats array is filled from the hall layout; ' +
      'seats and bookings are not returned.',
  })
  @ApiBadRequestResponse({
    description:
      'filmId/hallId is not a valid ObjectId (24 hex characters); ' +
      'film or hall with this id not found; ' +
      'startsAt is not a valid ISO 8601 date or is in the past; ' +
      'price is not a positive integer. The message says which.',
  })
  create(@Body() dto: CreateShowingDto): Promise<ShowingResponseDto> {
    return this.showingsService.create(dto);
  }

  // The query parameters (filmId, date, page, limit, sort) are listed in
  // Swagger automatically from ShowingsQueryDto's decorators.
  @Get()
  @ApiOkResponse({
    type: PaginatedShowingsDto,
    description:
      'One page of showings, sorted by start time (then _id). ' +
      'Each item has the film title and hall name instead of ids.',
  })
  @ApiBadRequestResponse({
    description:
      'page/limit is not an integer or out of range (page >= 1, 1 <= limit <= 100); ' +
      'date is not YYYY-MM-DD; sort is not asc/desc; ' +
      'filmId is not a valid ObjectId (24 hex characters)',
  })
  findAll(@Query() query: ShowingsQueryDto): Promise<PaginatedShowingsDto> {
    return this.showingsService.findAll(query);
  }

  @Get(':id')
  @ApiObjectIdParam('showing')
  @ApiOkResponse({ type: ShowingViewDto })
  @ApiNotFoundResponse({ description: 'Showing not found' })
  findOne(@Param('id', ParseObjectIdPipe) id: string): Promise<ShowingViewDto> {
    return this.showingsService.findOne(id);
  }

  @Get(':id/seats')
  @ApiObjectIdParam('showing')
  @ApiOkResponse({
    type: [SeatStatusDto],
    description:
      'Every seat of the hall with isBooked (computed from bookingId). ' +
      'Length = rows x seatsPerRow',
  })
  @ApiNotFoundResponse({ description: 'Showing not found' })
  getSeats(
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<SeatStatusDto[]> {
    return this.showingsService.getSeatMap(id);
  }
}
