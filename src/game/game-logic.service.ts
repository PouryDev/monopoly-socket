import { Injectable } from '@nestjs/common';
import { GameRepository, GameState } from '../repositories/game.repository';
import { PropertiesService, Property } from './properties.service';

export interface DiceResult {
  diceRoll: number;
  newPosition: number;
  getsAnotherTurn: boolean;
}

export interface ChanceCard {
  type: 'money' | 'move' | 'jail';
  amount?: number;
  spaces?: number;
  message: string;
}

@Injectable()
export class GameLogicService {
  private readonly CHANCE_CARDS: ChanceCard[] = [
    { type: 'money', amount: 200, message: 'Bank pays you $200' },
    { type: 'money', amount: -100, message: 'Pay $100 in taxes' },
    { type: 'move', spaces: 3, message: 'Advance 3 spaces' },
    { type: 'jail', message: 'Go to Jail!' },
    {
      type: 'money',
      amount: 50,
      message: 'You won a beauty contest! Collect $50',
    },
    { type: 'money', amount: -150, message: 'Pay hospital fees of $150' },
  ];

  constructor(
    private readonly gameRepository: GameRepository,
    private readonly propertiesService: PropertiesService,
  ) {}

  getNextPlayer(currentPlayer: number, players: number[]): number {
    const currentIndex = players.indexOf(currentPlayer);
    return players[(currentIndex + 1) % players.length];
  }

  async canPlayerRoll(gameId: number, userId: number): Promise<boolean> {
    const gameState = await this.gameRepository.getGameState(
      gameId,
    );
    if (!gameState) return false;

    if (gameState.currentPlayer !== userId) return false;

    if (await this.gameRepository.hasPlayerRolled(gameId, userId)) return false;

    return !(await this.gameRepository.isPlayerInJail(gameId, userId));
  }

  async rollDice(gameId: number, userId: number): Promise<DiceResult> {
    const diceRoll = Math.floor(Math.random() * 6) + 1;
    const currentPosition = await this.gameRepository.getPlayerPosition(
      gameId,
      userId,
    );
    const newPosition = (currentPosition + diceRoll) % 40;
    const getsAnotherTurn = diceRoll === 6;

    await this.gameRepository.setPlayerRolled(gameId, userId, true);

    await this.gameRepository.updatePlayerPosition(gameId, userId, newPosition);

    return {
      diceRoll,
      newPosition,
      getsAnotherTurn,
    };
  }

  async handlePropertyLanding(
    gameId: number,
    userId: number,
    position: number,
  ): Promise<{
    property?: Property;
    isAvailableForPurchase?: boolean;
    rentAmount?: number;
    ownerId?: number;
  }> {
    const property = this.propertiesService.getPropertyByPosition(position);
    if (!property) return {};

    const ownerId = await this.gameRepository.getPropertyOwner(
      gameId,
      property.id,
    );

    if (!ownerId) {
      return {
        property,
        isAvailableForPurchase: true,
      };
    } else if (ownerId !== userId) {
      const playerMoney = await this.gameRepository.getPlayerMoney(
        gameId,
        userId,
      );

      if (playerMoney >= property.rent) {
        await this.gameRepository.transferMoney(
          gameId,
          userId,
          ownerId,
          property.rent,
        );
        return {
          property,
          rentAmount: property.rent,
          ownerId,
        };
      }
    }

    return { property };
  }

  async canBuyProperty(
    gameId: number,
    userId: number,
    propertyId: number,
  ): Promise<{
    canBuy: boolean;
    reason?: string;
    property?: Property;
  }> {
    const property = this.propertiesService.getPropertyById(propertyId);
    if (!property) {
      return { canBuy: false, reason: 'Invalid property ID' };
    }

    const owner = await this.gameRepository.getPropertyOwner(
      gameId,
      propertyId,
    );
    if (owner) {
      return { canBuy: false, reason: 'Property already owned' };
    }

    const playerMoney = await this.gameRepository.getPlayerMoney(
      gameId,
      userId,
    );
    if (playerMoney < property.cost) {
      return { canBuy: false, reason: 'Not enough money' };
    }

    return { canBuy: true, property };
  }

  async buyProperty(
    gameId: number,
    userId: number,
    propertyId: number,
  ): Promise<{
    success: boolean;
    property?: Property;
    reason?: string;
  }> {
    const { canBuy, reason, property } = await this.canBuyProperty(
      gameId,
      userId,
      propertyId,
    );

    if (!canBuy) {
      return { success: false, reason };
    }

    const playerMoney = await this.gameRepository.getPlayerMoney(
      gameId,
      userId,
    );
    await this.gameRepository.updatePlayerMoney(
      gameId,
      userId,
      playerMoney - property!.cost,
    );
    await this.gameRepository.setPropertyOwner(gameId, propertyId, userId);

    return { success: true, property };
  }

  drawChanceCard(): ChanceCard {
    return this.CHANCE_CARDS[
      Math.floor(Math.random() * this.CHANCE_CARDS.length)
    ];
  }

  async applyChanceCard(
    gameId: number,
    userId: number,
    card: ChanceCard,
  ): Promise<void> {
    if (card.type === 'money' && card.amount !== undefined) {
      const currentMoney = await this.gameRepository.getPlayerMoney(
        gameId,
        userId,
      );
      const newMoney = currentMoney + card.amount;
      if (newMoney >= 0) {
        await this.gameRepository.updatePlayerMoney(gameId, userId, newMoney);
      }
    } else if (card.type === 'move' && card.spaces !== undefined) {
      const currentPosition = await this.gameRepository.getPlayerPosition(
        gameId,
        userId,
      );
      const newPosition = (currentPosition + card.spaces) % 40;
      await this.gameRepository.updatePlayerPosition(
        gameId,
        userId,
        newPosition,
      );
    } else if (card.type === 'jail') {
      await this.gameRepository.setPlayerJailStatus(gameId, userId, true);
    }
  }

  async validateGameAction(
    gameId: number,
    userId: number,
    action: string,
  ): Promise<{
    isValid: boolean;
    reason?: string;
    gameState?: GameState;
  }> {
    const gameState = await this.gameRepository.getGameState(gameId);
    if (!gameState) {
      return { isValid: false, reason: 'Game not found' };
    }

    if (gameState.status === 'finished') {
      return { isValid: false, reason: 'Game has ended' };
    }

    if (gameState.status === 'waiting' && action !== 'startGame') {
      return { isValid: false, reason: 'Game has not started' };
    }

    if (
      gameState.currentPlayer !== userId &&
      ['rollDice', 'endTurn'].includes(action)
    ) {
      return { isValid: false, reason: 'Not your turn' };
    }

    return { isValid: true, gameState };
  }
}
