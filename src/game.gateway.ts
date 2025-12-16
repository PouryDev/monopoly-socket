import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { Inject } from '@nestjs/common';
import { RedisClientType } from 'redis';
import { Socket, Server } from 'socket.io';
import { GameRepository } from './repositories/game.repository';
import { GameLogicService } from './game/game-logic.service';
import { PropertiesService } from './game/properties.service';
import { GameEventsService } from './events/game-events.service';

@WebSocketGateway({ cors: true })
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    @Inject('REDIS_CLIENT') private redisClient: RedisClientType,
    private readonly gameRepository: GameRepository,
    private readonly gameLogicService: GameLogicService,
    private readonly propertiesService: PropertiesService,
    private readonly gameEventsService: GameEventsService,
  ) {}

  handleConnection(@ConnectedSocket() client: Socket) {
    console.log(`[SOCKET][CONNECTION] Client connected: ${client.id}`);
    console.log(`[SOCKET][CONNECTION] Client IP: ${client.handshake.address}`);
    console.log(
      `[SOCKET][CONNECTION] Client headers:`,
      client.handshake.headers,
    );
  }

  handleDisconnect(@ConnectedSocket() client: Socket) {
    console.log(`[SOCKET][DISCONNECT] Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('createGame')
  async handleCreateGame(
    @MessageBody() data: { gameId: number; hostUserId: number },
    @ConnectedSocket() client: Socket,
  ) {
    const logPrefix = `[SOCKET][GAME][CREATE]`;

    console.log(`${logPrefix} Received createGame request:`, data);
    console.log(`${logPrefix} Client ID: ${client.id}`);

    try {
      const existingGames = await this.gameRepository.findGamesByPlayer(
        data.hostUserId,
      );
      console.log(
        `${logPrefix} Found existing games for user ${data.hostUserId}:`,
        existingGames,
      );

      if (existingGames.length > 0) {
        console.log(
          `${logPrefix} User ${data.hostUserId} is already in game(s):`,
          existingGames,
        );
        client.emit('error', { message: 'You are already in another game' });
        return;
      }

      const existingGame = await this.gameRepository.getGameState(data.gameId);
      if (existingGame) {
        console.log(`${logPrefix} Game ${data.gameId} already exists`);
        client.emit('error', { message: 'Game already exists' });
        return;
      }

      const gameState = await this.gameRepository.createGame(
        data.gameId,
        data.hostUserId,
      );

      await client.join(`game-${data.gameId}`);

      console.log(
        `${logPrefix} Game ${data.gameId} created by user ${data.hostUserId}`,
      );

      await this.gameEventsService.gameCreated(
        data.gameId,
        data.hostUserId,
        gameState,
      );

      this.server.to(`game-${data.gameId}`).emit('gameCreated', {
        gameId: data.gameId,
        hostUserId: data.hostUserId,
        gameState,
      });
    } catch (error) {
      console.error(`${logPrefix} Error creating game:`, error);
      client.emit('error', { message: 'Failed to create game' });
    }
  }

  @SubscribeMessage('joinGame')
  async handleJoinGame(
    @MessageBody() data: { gameId: number; userId: number },
    @ConnectedSocket() client: Socket,
  ) {
    const logPrefix = `[SOCKET][GAME][JOIN]`;

    try {
      const existingGames = await this.gameRepository.findGamesByPlayer(
        data.userId,
      );
      if (existingGames.length > 0 && !existingGames.includes(data.gameId)) {
        console.log(
          `${logPrefix} User ${data.userId} is already in game(s):`,
          existingGames,
        );
        client.emit('error', { message: 'You are already in another game' });
        return;
      }

      const gameState = await this.gameRepository.getGameState(data.gameId);
      if (!gameState) {
        console.log(`${logPrefix} Game ${data.gameId} not found`);
        client.emit('error', { message: 'Game not found' });
        return;
      }

      if (gameState.players.includes(data.userId)) {
        console.log(
          `${logPrefix} User ${data.userId} already in game ${data.gameId}`,
        );
        client.emit('error', { message: 'You are already in this game' });
        return;
      }

      gameState.players.push(data.userId);
      await this.gameRepository.updateGameState(data.gameId, gameState);
      await this.gameRepository.initializePlayer(data.gameId, data.userId);

      await client.join(`game-${data.gameId}`);
      console.log(
        `${logPrefix} Client ${client.id} joined game-${data.gameId}`,
      );

      await this.gameEventsService.playerJoined(
        data.gameId,
        data.userId,
        gameState,
      );

      this.server.to(`game-${data.gameId}`).emit('playerJoined', {
        userId: data.userId,
        gameState,
      });
    } catch (error) {
      console.error(`${logPrefix} Error joining game:`, error);
      client.emit('error', { message: 'Failed to join game' });
    }
  }

  @SubscribeMessage('startGame')
  async handleStartGame(
    @MessageBody() data: { gameId: number; userId: number },
  ) {
    const logPrefix = `[SOCKET][GAME][START]`;

    try {
      const gameState = await this.gameRepository.getGameState(data.gameId);
      if (!gameState) return;

      if (gameState.players[0] !== data.userId) {
        console.log(`${logPrefix} Only host can start the game`);
        return;
      }

      if (gameState.players.length < 2) {
        console.log(`${logPrefix} Need at least 2 players to start`);
        return;
      }

      gameState.status = 'playing';
      gameState.currentPlayer = gameState.players[0];

      await this.gameRepository.updateGameState(data.gameId, gameState);

      console.log(`${logPrefix} Game ${data.gameId} started`);

      this.server.to(`game-${data.gameId}`).emit('gameStarted', {
        gameState,
        currentPlayer: gameState.currentPlayer,
      });
    } catch (error) {
      console.error(`${logPrefix} Error starting game:`, error);
    }
  }

  @SubscribeMessage('rollDice')
  async handleRollDice(
    @MessageBody() data: { gameId: number; userId: number },
  ) {
    const logPrefix = `[SOCKET][GAME][ROLL_DICE]`;

    try {
      const canRoll = await this.gameLogicService.canPlayerRoll(
        data.gameId,
        data.userId,
      );
      if (!canRoll) {
        console.log(`${logPrefix} Player ${data.userId} cannot roll dice`);
        return;
      }

      const diceResult = await this.gameLogicService.rollDice(
        data.gameId,
        data.userId,
      );
      const propertyResult = await this.gameLogicService.handlePropertyLanding(
        data.gameId,
        data.userId,
        diceResult.newPosition,
      );

      if (propertyResult.isAvailableForPurchase) {
        this.server.to(`game-${data.gameId}`).emit('propertyAvailable', {
          propertyId: propertyResult.property!.id,
          propertyName: propertyResult.property!.name,
          cost: propertyResult.property!.cost,
          userId: data.userId,
        });
      } else if (propertyResult.rentAmount) {
        this.server.to(`game-${data.gameId}`).emit('rentPaid', {
          fromUser: data.userId,
          toUser: propertyResult.ownerId!,
          propertyId: propertyResult.property!.id,
          amount: propertyResult.rentAmount,
        });
      }

      await this.gameEventsService.diceRolled(data.gameId, data.userId, {
        diceRoll: diceResult.diceRoll,
        newPosition: diceResult.newPosition,
        property: propertyResult.property || null,
        getsAnotherTurn: diceResult.getsAnotherTurn,
      });

      this.server.to(`game-${data.gameId}`).emit('diceRolled', {
        userId: data.userId,
        diceRoll: diceResult.diceRoll,
        newPosition: diceResult.newPosition,
        property: propertyResult.property || null,
        getsAnotherTurn: diceResult.getsAnotherTurn,
      });

      if (!diceResult.getsAnotherTurn) {
        setTimeout(() => {
          this.handleEndTurn({
            gameId: data.gameId,
            userId: data.userId,
          }).catch((error) => {
            console.error('Error auto-ending turn:', error);
          });
        }, 3000);
      }
    } catch (error) {
      console.error(`${logPrefix} Error rolling dice:`, error);
    }
  }

  @SubscribeMessage('buyProperty')
  async handleBuyProperty(
    @MessageBody() data: { gameId: number; userId: number; propertyId: number },
  ) {
    const logPrefix = `[SOCKET][GAME][BUY_PROPERTY]`;

    try {
      const result = await this.gameLogicService.buyProperty(
        data.gameId,
        data.userId,
        data.propertyId,
      );

      if (!result.success) {
        console.log(`${logPrefix} ${result.reason}`);
        return;
      }

      console.log(
        `${logPrefix} User ${data.userId} bought property ${data.propertyId}`,
      );

      this.server.to(`game-${data.gameId}`).emit('propertyBought', {
        userId: data.userId,
        propertyId: data.propertyId,
        propertyName: result.property!.name,
        cost: result.property!.cost,
      });
    } catch (error) {
      console.error(`${logPrefix} Error buying property:`, error);
    }
  }

  @SubscribeMessage('endTurn')
  async handleEndTurn(@MessageBody() data: { gameId: number; userId: number }) {
    const logPrefix = `[SOCKET][GAME][END_TURN]`;

    try {
      const gameState = await this.gameRepository.getGameState(data.gameId);
      if (!gameState) return;

      if (gameState.currentPlayer !== data.userId) {
        console.log(`${logPrefix} Not user's turn`);
        return;
      }

      const nextPlayer = this.gameLogicService.getNextPlayer(
        data.userId,
        gameState.players,
      );

      await this.gameRepository.clearAllRolledStatus(data.gameId);
      gameState.currentPlayer = nextPlayer;
      await this.gameRepository.updateGameState(data.gameId, gameState);

      console.log(
        `${logPrefix} Turn changed from ${data.userId} to ${nextPlayer}`,
      );

      this.server.to(`game-${data.gameId}`).emit('turnChanged', {
        currentPlayer: nextPlayer,
        gameState,
      });
    } catch (error) {
      console.error(`${logPrefix} Error ending turn:`, error);
    }
  }

  @SubscribeMessage('reconnect')
  async handleReconnect(
    @MessageBody() data: { gameId: number; userId: number },
    @ConnectedSocket() client: Socket,
  ) {
    await client.join(`game-${data.gameId}`);
    console.log(
      `[SOCKET][GAME][RECONNECT] Client ${client.id} reconnected to game-${data.gameId}`,
    );
  }

  @SubscribeMessage('leaveGame')
  async handleLeaveGame(
    @MessageBody() data: { gameId: number; userId: number },
    @ConnectedSocket() client: Socket,
  ) {
    const logPrefix = `[SOCKET][GAME][LEAVE]`;

    try {
      const gameState = await this.gameRepository.getGameState(data.gameId);
      if (!gameState) return;

      gameState.players = gameState.players.filter((p) => p !== data.userId);

      if (gameState.players.length === 0) {
        gameState.status = 'finished';
      } else if (gameState.currentPlayer === data.userId) {
        gameState.currentPlayer = gameState.players[0];
      }

      await this.gameRepository.updateGameState(data.gameId, gameState);
      await this.gameRepository.removePlayer(data.gameId, data.userId);
      await client.leave(`game-${data.gameId}`);

      console.log(`${logPrefix} User ${data.userId} left game ${data.gameId}`);

      this.server.to(`game-${data.gameId}`).emit('playerLeft', {
        userId: data.userId,
        gameState,
      });

      if (gameState.status === 'finished') {
        await this.gameRepository.deleteGame(data.gameId);
        this.server
          .to(`game-${data.gameId}`)
          .emit('gameEnded', { gameId: data.gameId });
      }
    } catch (error) {
      console.error(`${logPrefix} Error leaving game:`, error);
    }
  }

  @SubscribeMessage('tradeProperty')
  async handleTradeProperty(
    @MessageBody()
    data: {
      userId: number;
      gameId: number;
      propertyId: number;
      originUserId: number;
      targetUserId: number;
    },
  ) {
    const logPrefix = `[SOCKET][GAME][TRADE_PROPERTY]`;

    try {
      const owner = await this.gameRepository.getPropertyOwner(
        data.gameId,
        data.propertyId,
      );

      if (owner !== data.originUserId) {
        console.log(
          `${logPrefix} User ${data.userId} is not the owner of property ${data.propertyId}`,
        );
        return;
      }

      await this.gameRepository.setPropertyOwner(
        data.gameId,
        data.propertyId,
        data.targetUserId,
      );

      console.log(
        `${logPrefix} Property ${data.propertyId} traded from ${data.originUserId} to ${data.targetUserId}`,
      );

      this.server.to(`game-${data.gameId}`).emit('propertyTraded', {
        fromUser: data.originUserId,
        toUser: data.targetUserId,
        propertyId: data.propertyId,
      });
    } catch (error) {
      console.error(`${logPrefix} Error trading property:`, error);
    }
  }

  @SubscribeMessage('takeChance')
  async handleChanceCard(
    @MessageBody() data: { gameId: number; userId: number },
  ) {
    const logPrefix = `[SOCKET][GAME][CHANCE]`;

    try {
      const card = this.gameLogicService.drawChanceCard();
      await this.gameLogicService.applyChanceCard(
        data.gameId,
        data.userId,
        card,
      );

      console.log(
        `${logPrefix} User ${data.userId} drew chance card: ${card.message}`,
      );

      this.server.to(`game-${data.gameId}`).emit('chanceCardDrawn', {
        userId: data.userId,
        message: card.message,
        cardType: card.type,
      });
    } catch (error) {
      console.error(`${logPrefix} Error handling chance card:`, error);
    }
  }

  @SubscribeMessage('getGameState')
  async handleGetGameState(
    @MessageBody() data: { gameId: number },
    @ConnectedSocket() client: Socket,
  ) {
    const logPrefix = `[SOCKET][GAME][GET_STATE]`;

    try {
      const gameState = await this.gameRepository.getGameState(data.gameId);
      if (!gameState) {
        client.emit('gameNotFound', { gameId: data.gameId });
        return;
      }

      const playerData = await this.gameRepository.getAllPlayerData(
        data.gameId,
        gameState.players,
      );
      const properties = await this.gameRepository.getAllProperties(
        data.gameId,
      );

      client.emit('gameState', {
        gameId: data.gameId,
        gameState,
        playerData,
        properties,
        propertiesList: this.propertiesService.getAllProperties(),
      });
    } catch (error) {
      console.error(`${logPrefix} Error getting game state:`, error);
    }
  }
}
