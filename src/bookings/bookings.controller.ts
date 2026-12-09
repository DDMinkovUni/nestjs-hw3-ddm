import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiObjectIdParam } from '../common/api-object-id-param.decorator.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { BookingsService } from './bookings.service.js';
import { BookingResponseDto } from './dto/booking-response.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

// No prefix in @Controller(): this controller serves URLs under both
// /bookings and /showings/:id/bookings.
@ApiTags('bookings')
@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('bookings')
  @ApiOkResponse({
    type: [BookingResponseDto],
    description:
      'All bookings of all showings (collected from every showing document)',
  })
  findAll(): Promise<BookingResponseDto[]> {
    return this.bookingsService.findAll();
  }

  @Post('showings/:id/bookings')
  @ApiObjectIdParam('showing', [
    'seats is empty',
    'an element misses row/seat',
    'a seat is repeated',
    'a seat is outside the hall or not a positive integer',
  ])
  @ApiCreatedResponse({
    type: BookingResponseDto,
    description: 'Booking created, with id and totalPrice',
  })
  @ApiNotFoundResponse({ description: 'Showing not found' })
  @ApiConflictResponse({
    description: 'At least one seat is already booked; nothing was booked',
  })
  create(
    @Param('id', ParseObjectIdPipe) showingId: string,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    return this.bookingsService.create(showingId, dto);
  }

  @Get('showings/:id/bookings')
  @ApiObjectIdParam('showing')
  @ApiOkResponse({ type: [BookingResponseDto] })
  @ApiNotFoundResponse({ description: 'Showing not found' })
  findByShowing(
    @Param('id', ParseObjectIdPipe) showingId: string,
  ): Promise<BookingResponseDto[]> {
    return this.bookingsService.findByShowing(showingId);
  }

  @Delete('bookings/:id')
  @ApiObjectIdParam('booking')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description: 'Booking cancelled, its seats are free again',
  })
  @ApiNotFoundResponse({ description: 'No showing contains this booking' })
  remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    return this.bookingsService.remove(id);
  }
}
