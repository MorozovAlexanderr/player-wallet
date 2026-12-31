import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  type CreatePlayer,
  createPlayerSchema,
  playerIdSchema,
} from './players.schemas.js';
import { PlayersService } from './players.service.js';

@Controller('players')
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Post()
  create(@Body({ schema: createPlayerSchema }) body: CreatePlayer) {
    return this.playersService.create(body);
  }

  @Get(':id/balance')
  async getBalance(@Param('id', { schema: playerIdSchema }) id: string) {
    const { balance, currency } = await this.playersService.getById(id);
    return { balance, currency };
  }
}
