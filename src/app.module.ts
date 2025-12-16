import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisModule } from './redis/redis.module';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GameGateway } from './game.gateway';
import { GameRepository } from './repositories/game.repository';
import { GameLogicService } from './game/game-logic.service';
import { PropertiesService } from './game/properties.service';
import { GameEventsService } from './events/game-events.service';
import { AggregationServiceImpl } from './services/aggregation.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    RedisModule,
    RabbitMQModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    GameGateway,
    GameRepository,
    GameLogicService,
    PropertiesService,
    GameEventsService,
    {
      provide: 'AggregationService',
      useClass: AggregationServiceImpl,
    },
  ],
})
export class AppModule {}
