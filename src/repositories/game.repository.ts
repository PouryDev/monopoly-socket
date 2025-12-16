import { Injectable, Inject } from '@nestjs/common';
import { RedisClientType } from 'redis';

export interface GameState {
  status: 'waiting' | 'playing' | 'finished';
  currentPlayer: number;
  players: number[];
}

export interface PlayerData {
  money: number;
  position: number;
  inJail: boolean;
}

@Injectable()
export class GameRepository {
  private readonly GAME_STATE_KEY = 'game:state:';
  private readonly GAME_MONEY_KEY = 'game:money:';
  private readonly GAME_POSITIONS_KEY = 'game:positions:';
  private readonly GAME_PLAYERS_KEY = 'game:players:';
  private readonly GAME_PROPERTIES_KEY = 'game:properties:';
  private readonly GAME_JAIL_KEY = 'game:jail:';
  private readonly GAME_ROLLED_KEY = 'game:state:rolled:';

  constructor(
    @Inject('REDIS_CLIENT') private readonly redisClient: RedisClientType,
  ) {}

  async createGame(gameId: number, hostUserId: number): Promise<GameState> {
    const gameState: GameState = {
      status: 'waiting',
      currentPlayer: hostUserId,
      players: [hostUserId],
    };

    await this.redisClient.set(
      `${this.GAME_STATE_KEY}${gameId}`,
      JSON.stringify(gameState),
    );

    await this.initializePlayer(gameId, hostUserId);

    return gameState;
  }

  async getGameState(gameId: number): Promise<GameState | null> {
    const gameStateStr = await this.redisClient.get(
      `${this.GAME_STATE_KEY}${gameId}`,
    );
    if (!gameStateStr) return null;
    return JSON.parse(gameStateStr) as GameState;
  }

  async updateGameState(gameId: number, gameState: GameState): Promise<void> {
    await this.redisClient.set(
      `${this.GAME_STATE_KEY}${gameId}`,
      JSON.stringify(gameState),
    );
  }

  async deleteGame(gameId: number): Promise<void> {
    await this.redisClient.del(`${this.GAME_STATE_KEY}${gameId}`);
    await this.redisClient.del(`${this.GAME_MONEY_KEY}${gameId}`);
    await this.redisClient.del(`${this.GAME_POSITIONS_KEY}${gameId}`);
    await this.redisClient.del(`${this.GAME_JAIL_KEY}${gameId}`);
    await this.redisClient.del(`${this.GAME_PROPERTIES_KEY}${gameId}`);
    await this.redisClient.del(`${this.GAME_ROLLED_KEY}${gameId}`);
  }

  async initializePlayer(gameId: number, userId: number): Promise<void> {
    await this.redisClient.hSet(
      `${this.GAME_MONEY_KEY}${gameId}`,
      userId.toString(),
      '1500',
    );
    await this.redisClient.hSet(
      `${this.GAME_POSITIONS_KEY}${gameId}`,
      userId.toString(),
      '0',
    );
    await this.redisClient.hSet(
      `${this.GAME_ROLLED_KEY}${gameId}`,
      userId.toString(),
      'false',
    );
    await this.redisClient.set(`${this.GAME_PLAYERS_KEY}${userId}`, gameId);
  }

  async getPlayerData(gameId: number, userId: number): Promise<PlayerData> {
    const [money, position, inJail] = await Promise.all([
      this.redisClient.hGet(
        `${this.GAME_MONEY_KEY}${gameId}`,
        userId.toString(),
      ),
      this.redisClient.hGet(
        `${this.GAME_POSITIONS_KEY}${gameId}`,
        userId.toString(),
      ),
      this.redisClient.hGet(
        `${this.GAME_JAIL_KEY}${gameId}`,
        userId.toString(),
      ),
    ]);

    return {
      money: parseInt(money || '0'),
      position: parseInt(position || '0'),
      inJail: inJail === 'true',
    };
  }

  async getAllPlayerData(
    gameId: number,
    playerIds: number[],
  ): Promise<Record<number, PlayerData>> {
    const playerData: Record<number, PlayerData> = {};

    for (const playerId of playerIds) {
      playerData[playerId] = await this.getPlayerData(gameId, playerId);
    }

    return playerData;
  }

  async removePlayer(gameId: number, userId: number): Promise<void> {
    await Promise.all([
      this.redisClient.hDel(
        `${this.GAME_MONEY_KEY}${gameId}`,
        userId.toString(),
      ),
      this.redisClient.hDel(
        `${this.GAME_POSITIONS_KEY}${gameId}`,
        userId.toString(),
      ),
      this.redisClient.hDel(
        `${this.GAME_JAIL_KEY}${gameId}`,
        userId.toString(),
      ),
      this.redisClient.hDel(
        `${this.GAME_ROLLED_KEY}${gameId}`,
        userId.toString(),
      ),
    ]);
  }

  async getPlayerMoney(gameId: number, userId: number): Promise<number> {
    const money = await this.redisClient.hGet(
      `${this.GAME_MONEY_KEY}${gameId}`,
      userId.toString(),
    );
    return parseInt(money || '0');
  }

  async updatePlayerMoney(
    gameId: number,
    userId: number,
    amount: number,
  ): Promise<void> {
    await this.redisClient.hSet(
      `${this.GAME_MONEY_KEY}${gameId}`,
      userId.toString(),
      amount.toString(),
    );
  }

  async transferMoney(
    gameId: number,
    fromUserId: number,
    toUserId: number,
    amount: number,
  ): Promise<void> {
    const [fromMoney, toMoney] = await Promise.all([
      this.getPlayerMoney(gameId, fromUserId),
      this.getPlayerMoney(gameId, toUserId),
    ]);

    await Promise.all([
      this.updatePlayerMoney(gameId, fromUserId, fromMoney - amount),
      this.updatePlayerMoney(gameId, toUserId, toMoney + amount),
    ]);
  }

  async getPlayerPosition(gameId: number, userId: number): Promise<number> {
    const position = await this.redisClient.hGet(
      `${this.GAME_POSITIONS_KEY}${gameId}`,
      userId.toString(),
    );
    return parseInt(position || '0');
  }

  async updatePlayerPosition(
    gameId: number,
    userId: number,
    position: number,
  ): Promise<void> {
    await this.redisClient.hSet(
      `${this.GAME_POSITIONS_KEY}${gameId}`,
      userId.toString(),
      position.toString(),
    );
  }

  async isPlayerInJail(gameId: number, userId: number): Promise<boolean> {
    const inJail = await this.redisClient.hGet(
      `${this.GAME_JAIL_KEY}${gameId}`,
      userId.toString(),
    );
    return inJail === 'true';
  }

  async setPlayerJailStatus(
    gameId: number,
    userId: number,
    inJail: boolean,
  ): Promise<void> {
    await this.redisClient.hSet(
      `${this.GAME_JAIL_KEY}${gameId}`,
      userId.toString(),
      inJail.toString(),
    );
  }

  async getPropertyOwner(
    gameId: number,
    propertyId: number,
  ): Promise<number | null> {
    const owner = await this.redisClient.hGet(
      `${this.GAME_PROPERTIES_KEY}${gameId}`,
      propertyId.toString(),
    );
    return owner ? parseInt(owner) : null;
  }

  async setPropertyOwner(
    gameId: number,
    propertyId: number,
    userId: number,
  ): Promise<void> {
    await this.redisClient.hSet(
      `${this.GAME_PROPERTIES_KEY}${gameId}`,
      propertyId.toString(),
      userId.toString(),
    );
  }

  async getAllProperties(gameId: number): Promise<Record<string, string>> {
    return await this.redisClient.hGetAll(
      `${this.GAME_PROPERTIES_KEY}${gameId}`,
    );
  }

  async hasPlayerRolled(gameId: number, userId: number): Promise<boolean> {
    const hasRolled = await this.redisClient.hGet(
      `${this.GAME_ROLLED_KEY}${gameId}`,
      userId.toString(),
    );
    return hasRolled === 'true';
  }

  async setPlayerRolled(
    gameId: number,
    userId: number,
    hasRolled: boolean,
  ): Promise<void> {
    await this.redisClient.hSet(
      `${this.GAME_ROLLED_KEY}${gameId}`,
      userId.toString(),
      hasRolled.toString(),
    );
  }

  async clearAllRolledStatus(gameId: number): Promise<void> {
    await this.redisClient.del(`${this.GAME_ROLLED_KEY}${gameId}`);
  }

  async findGamesByPlayer(userId: number): Promise<number[]> {
    const gameId = await this.redisClient.get(
      `${this.GAME_PLAYERS_KEY}${userId}`,
    );
    return gameId ? [parseInt(gameId)] : [];
  }
}
