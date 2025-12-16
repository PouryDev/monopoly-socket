import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { Property } from '../game/properties.service';
import { GameState } from '../repositories/game.repository';
import { ChanceCard } from '../game/game-logic.service';

export interface GameEvent {
  type: string;
  gameId: number;
  userId?: number;
  timestamp: string;
  data: any;
}

@Injectable()
export class GameEventsService {
  private readonly EXCHANGE_NAME = 'monopoly.game.events';
  private readonly ROUTING_KEY_PREFIX = 'game.event.';

  constructor(private readonly amqpConnection: AmqpConnection) {}

  private async publishEvent(event: GameEvent): Promise<void> {
    const routingKey = `${this.ROUTING_KEY_PREFIX}${event.type}`;

    try {
      await this.amqpConnection.publish(this.EXCHANGE_NAME, routingKey, event, {
        persistent: true,
        timestamp: Date.now(),
      });
      console.log(`[RABBITMQ] Successfully published event: ${routingKey}`);
    } catch (error) {
      console.error(`[RABBITMQ] Failed to publish event ${event.type}:`, error);
    }
  }

  async gameCreated(
    gameId: number,
    hostUserId: number,
    gameState: GameState,
  ): Promise<void> {
    await this.publishEvent({
      type: 'game_created',
      gameId,
      userId: hostUserId,
      timestamp: new Date().toISOString(),
      data: { states: gameState },
    });
  }

  async playerJoined(
    gameId: number,
    userId: number,
    gameState: GameState,
  ): Promise<void> {
    await this.publishEvent({
      type: 'player_joined',
      gameId,
      userId,
      timestamp: new Date().toISOString(),
      data: { states: gameState },
    });
  }

  async gameStarted(gameId: number, gameState: GameState): Promise<void> {
    await this.publishEvent({
      type: 'game_started',
      gameId,
      timestamp: new Date().toISOString(),
      data: { states: gameState },
    });
  }

  async playerLeft(
    gameId: number,
    userId: number,
    gameState: GameState,
  ): Promise<void> {
    await this.publishEvent({
      type: 'player_left',
      gameId,
      userId,
      timestamp: new Date().toISOString(),
      data: { states: gameState },
    });
  }

  async gameEnded(gameId: number): Promise<void> {
    await this.publishEvent({
      type: 'game_ended',
      gameId,
      timestamp: new Date().toISOString(),
      data: {},
    });
  }

  async diceRolled(
    gameId: number,
    userId: number,
    diceResult: any,
  ): Promise<void> {
    await this.publishEvent({
      type: 'dice_rolled',
      gameId,
      userId,
      timestamp: new Date().toISOString(),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      data: { diceResult },
    });
  }

  async propertyBought(
    gameId: number,
    userId: number,
    propertyData: Property,
  ): Promise<void> {
    await this.publishEvent({
      type: 'property_bought',
      gameId,
      userId,
      timestamp: new Date().toISOString(),
      data: { propertyData },
    });
  }

  async rentPaid(
    gameId: number,
    fromUserId: number,
    toUserId: number,
    rentData: number,
  ): Promise<void> {
    await this.publishEvent({
      type: 'rent_paid',
      gameId,
      userId: fromUserId,
      timestamp: new Date().toISOString(),
      data: { targetUser: toUserId, rent: rentData },
    });
  }

  async turnChanged(
    gameId: number,
    fromUserId: number,
    toUserId: number,
    gameState: GameState,
  ): Promise<void> {
    await this.publishEvent({
      type: 'turn_changed',
      gameId,
      userId: fromUserId,
      timestamp: new Date().toISOString(),
      data: { user_id: toUserId, states: gameState },
    });
  }

  async propertyTraded(
    gameId: number,
    fromUserId: number,
    toUserId: number,
    propertyData: Property,
  ): Promise<void> {
    await this.publishEvent({
      type: 'property_traded',
      gameId,
      userId: fromUserId,
      timestamp: new Date().toISOString(),
      data: { user_id: toUserId, property: propertyData },
    });
  }

  async chanceCardDrawn(
    gameId: number,
    userId: number,
    cardData: ChanceCard,
  ): Promise<void> {
    await this.publishEvent({
      type: 'chance_card_drawn',
      gameId,
      userId,
      timestamp: new Date().toISOString(),
      data: { chance_card: cardData, user_id: userId },
    });
  }

  async playerInJail(gameId: number, userId: number): Promise<void> {
    await this.publishEvent({
      type: 'player_in_jail',
      gameId,
      userId,
      timestamp: new Date().toISOString(),
      data: {},
    });
  }
}
