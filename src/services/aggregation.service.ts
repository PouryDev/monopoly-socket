import { Injectable, Inject } from '@nestjs/common';
import { RedisClientType } from 'redis';
import { GameRepository } from '../repositories/game.repository';
import { PropertiesService } from '../game/properties.service';
import { GameLogicService } from '../game/game-logic.service';
import {
  AggregatedGameState,
  AggregatedPlayerData,
  AggregatedPropertyData,
  GameEconomyData,
  GameStatisticsData,
  AggregatedTurnData,
  GameAnalyticsData,
  PlayerRankingData,
  GameMetricsData,
  PlayerMetricsData,
  PropertyMetricsData,
  EconomicMetricsData,
  RealTimeEventAggregation,
  EventTrendData,
  PerformanceMetricsData,
  UserBehaviorData,
  PredictiveGameData,
  RiskFactorData,
  GameRecommendationData,
  AggregationConfig,
  AggregationService,
} from '../domain/aggregated-data.types';

@Injectable()
export class AggregationServiceImpl implements AggregationService {
  private config: AggregationConfig = {
    updateInterval: 5000, // 5 seconds
    retentionPeriod: 7 * 24 * 60 * 60 * 1000, // 7 days
    batchSize: 100,
    enableRealTime: true,
    enableAnalytics: true,
    enablePredictions: true,
    enablePerformance: true,
    enableUserBehavior: true,
  };

  constructor(
    @Inject('REDIS_CLIENT') private readonly redisClient: RedisClientType,
    private readonly gameRepository: GameRepository,
    private readonly propertiesService: PropertiesService,
    private readonly gameLogicService: GameLogicService,
  ) {}

  async aggregateGameState(gameId: number): Promise<AggregatedGameState> {
    const gameState = await this.gameRepository.getGameState(gameId);
    if (!gameState) {
      throw new Error(`Game ${gameId} not found`);
    }

    const players = await this.aggregatePlayerData(gameId, gameState);
    const properties = await this.aggregatePropertyData(gameId);
    const economy = await this.aggregateEconomyData(gameId, players, properties);
    const statistics = await this.aggregateStatisticsData(gameId);
    const currentTurn = await this.aggregateTurnData(gameId, gameState);

    return {
      gameId,
      gameState,
      players,
      properties,
      economy,
      statistics,
      currentTurn,
      lastUpdated: new Date().toISOString(),
    };
  }

  private async aggregatePlayerData(
    gameId: number,
    gameState: any,
  ): Promise<AggregatedPlayerData[]> {
    const players: AggregatedPlayerData[] = [];

    for (const playerId of gameState.players) {
      const playerData = await this.gameRepository.getPlayerData(gameId, playerId);
      const playerProperties = await this.getPlayerProperties(gameId, playerId);
      
      const totalPropertyValue = playerProperties.reduce(
        (sum, prop) => sum + (prop.price || 0),
        0,
      );

      const totalRentCollected = await this.getPlayerRentCollected(gameId, playerId);
      const totalRentPaid = await this.getPlayerRentPaid(gameId, playerId);

      players.push({
        userId: playerId,
        username: `Player ${playerId}`, // This should come from user service
        money: playerData.money,
        netWorth: playerData.money + totalPropertyValue,
        position: playerData.position,
        inJail: playerData.inJail,
        turnsInJail: await this.getPlayerTurnsInJail(gameId, playerId),
        hasGetOutOfJailCard: await this.getPlayerGetOutOfJailCard(gameId, playerId),
        hasRolled: await this.gameRepository.hasPlayerRolled(gameId, playerId),
        isCurrentTurn: gameState.currentPlayer === playerId,
        properties: playerProperties,
        propertyCount: playerProperties.length,
        totalPropertyValue,
        totalRentCollected,
        totalRentPaid,
        isBankrupt: playerData.money <= 0 && totalPropertyValue === 0,
        isEliminated: await this.isPlayerEliminated(gameId, playerId),
        joinedAt: await this.getPlayerJoinedAt(gameId, playerId),
        lastActiveAt: await this.getPlayerLastActiveAt(gameId, playerId),
      });
    }

    return players;
  }

  private async aggregatePropertyData(gameId: number): Promise<AggregatedPropertyData[]> {
    const allProperties = this.propertiesService.getAllProperties();
    const gameProperties = await this.gameRepository.getAllProperties(gameId);
    const properties: AggregatedPropertyData[] = [];

    for (const property of allProperties) {
      const ownerId = gameProperties[property.id.toString()];
      const ownerUsername = ownerId ? `Player ${ownerId}` : undefined;
      
      const houses = await this.getPropertyHouses(gameId, property.id);
      const hotels = await this.getPropertyHotels(gameId, property.id);
      const isMortgaged = await this.isPropertyMortgaged(gameId, property.id);
      const isMonopoly = await this.isPropertyMonopoly(gameId, property.id);
      
      const totalRentCollected = await this.getPropertyRentCollected(gameId, property.id);
      const lastRentCollectedAt = await this.getPropertyLastRentCollectedAt(gameId, property.id);

      properties.push({
        propertyId: property.id,
        name: property.name,
        type: 'street', // This should be determined from property data
        position: property.id,
        colorGroup: property.color,
        price: property.cost,
        rent: property.rent,
        monopolyRent: property.rent * 2, // Simplified calculation
        rentPerHouse: property.rent * 2,
        hotelRent: property.rent * 10,
        housePrice: property.cost / 2,
        hotelPrice: property.cost,
        mortgageValue: property.cost / 2,
        ownerId: ownerId ? parseInt(ownerId) : undefined,
        ownerUsername,
        houses,
        hotels,
        isMortgaged,
        isMonopoly,
        canBuildHouses: !isMortgaged && isMonopoly && houses < 4,
        canBuildHotels: !isMortgaged && isMonopoly && houses === 4 && hotels === 0,
        canMortgage: !isMortgaged && ownerId !== undefined,
        canUnmortgage: isMortgaged && ownerId !== undefined,
        totalRentCollected,
        lastRentCollectedAt,
      });
    }

    return properties;
  }

  private async aggregateEconomyData(
    gameId: number,
    players: AggregatedPlayerData[],
    properties: AggregatedPropertyData[],
  ): Promise<GameEconomyData> {
    const totalMoneyInGame = players.reduce((sum, player) => sum + player.money, 0);
    const totalProperties = properties.filter(p => p.ownerId !== undefined).length;
    const totalHouses = properties.reduce((sum, p) => sum + p.houses, 0);
    const totalHotels = properties.reduce((sum, p) => sum + p.hotels, 0);
    const totalMortgaged = properties.filter(p => p.isMortgaged).length;

    const transactions = await this.getGameTransactions(gameId);
    const totalTransactions = transactions.length;
    const averageTransaction = totalTransactions > 0 
      ? transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0) / totalTransactions 
      : 0;
    const largestTransaction = Math.max(...transactions.map(t => Math.abs(t.amount)), 0);
    const smallestTransaction = Math.min(...transactions.map(t => Math.abs(t.amount)), 0);

    const moneyDistribution = this.calculateMoneyDistribution(players);
    const propertyDistribution = this.calculatePropertyDistribution(players);

    return {
      totalMoneyInGame,
      totalProperties,
      totalHouses,
      totalHotels,
      totalMortgaged,
      totalTransactions,
      averageTransaction,
      largestTransaction,
      smallestTransaction,
      moneyDistribution,
      propertyDistribution,
    };
  }

  private async aggregateStatisticsData(gameId: number): Promise<GameStatisticsData> {
    const gameStartTime = await this.getGameStartTime(gameId);
    const gameDuration = gameStartTime 
      ? (Date.now() - new Date(gameStartTime).getTime()) / 1000 
      : 0;

    const totalTurns = await this.getGameTotalTurns(gameId);
    const totalDiceRolls = await this.getGameTotalDiceRolls(gameId);
    const totalPropertiesBought = await this.getGameTotalPropertiesBought(gameId);
    const totalPropertiesSold = await this.getGameTotalPropertiesSold(gameId);
    const totalRentTransactions = await this.getGameTotalRentTransactions(gameId);
    const totalChanceCards = await this.getGameTotalChanceCards(gameId);
    const totalJailEvents = await this.getGameTotalJailEvents(gameId);

    const turnDurations = await this.getGameTurnDurations(gameId);
    const averageTurnDuration = turnDurations.length > 0 
      ? turnDurations.reduce((sum, d) => sum + d, 0) / turnDurations.length 
      : 0;
    const longestTurnDuration = Math.max(...turnDurations, 0);
    const shortestTurnDuration = Math.min(...turnDurations, 0);

    return {
      gameDuration,
      totalTurns,
      totalDiceRolls,
      totalPropertiesBought,
      totalPropertiesSold,
      totalRentTransactions,
      totalChanceCards,
      totalJailEvents,
      averageTurnDuration,
      longestTurnDuration,
      shortestTurnDuration,
    };
  }

  private async aggregateTurnData(gameId: number, gameState: any): Promise<AggregatedTurnData> {
    const currentPlayerId = gameState.currentPlayer;
    const currentPlayerUsername = `Player ${currentPlayerId}`;
    const turnNumber = await this.getGameTurnNumber(gameId);
    const turnStartTime = await this.getCurrentTurnStartTime(gameId);
    const turnDuration = turnStartTime 
      ? (Date.now() - new Date(turnStartTime).getTime()) / 1000 
      : 0;
    const hasRolled = await this.gameRepository.hasPlayerRolled(gameId, currentPlayerId);
    const canEndTurn = hasRolled && !await this.gameLogicService.canPlayerRoll(gameId, currentPlayerId);
    
    const availableActions = await this.getAvailableActions(gameId, currentPlayerId);

    return {
      currentPlayerId,
      currentPlayerUsername,
      turnNumber,
      turnStartTime,
      turnDuration,
      hasRolled,
      canEndTurn,
      availableActions,
    };
  }

  async aggregateAnalytics(gameId: number): Promise<GameAnalyticsData> {
    const gameState = await this.gameRepository.getGameState(gameId);
    if (!gameState) {
      throw new Error(`Game ${gameId} not found`);
    }

    const gameStartTime = await this.getGameStartTime(gameId);
    const gameEndTime = await this.getGameEndTime(gameId);
    const duration = gameStartTime && gameEndTime 
      ? (new Date(gameEndTime).getTime() - new Date(gameStartTime).getTime()) / 1000 
      : 0;

    const playerCount = gameState.players.length;
    const winnerId = await this.getGameWinner(gameId);
    const winnerUsername = winnerId ? `Player ${winnerId}` : undefined;

    const finalRankings = await this.calculateFinalRankings(gameId);
    const gameMetrics = await this.calculateGameMetrics(gameId);
    const playerMetrics = await this.calculatePlayerMetrics(gameId);
    const propertyMetrics = await this.calculatePropertyMetrics(gameId);
    const economicMetrics = await this.calculateEconomicMetrics(gameId);

    return {
      gameId,
      gameStartTime,
      gameEndTime,
      duration,
      playerCount,
      winnerId,
      winnerUsername,
      finalRankings,
      gameMetrics,
      playerMetrics,
      propertyMetrics,
      economicMetrics,
    };
  }

  async aggregateRealTimeEvents(gameId: number): Promise<RealTimeEventAggregation> {
    const events = await this.getGameEvents(gameId);
    const eventCount = events.length;
    const lastEventTime = events.length > 0 ? events[events.length - 1].timestamp : new Date().toISOString();
    
    const eventTrend = this.calculateEventTrend(events);
    const activePlayers = await this.getActivePlayersCount(gameId);
    const gameStatus = await this.getGameStatus(gameId);

    return {
      gameId,
      timestamp: new Date().toISOString(),
      eventType: 'aggregation',
      eventCount,
      lastEventTime,
      eventTrend,
      activePlayers,
      gameStatus,
    };
  }

  async aggregatePerformanceMetrics(): Promise<PerformanceMetricsData[]> {
    const metrics: PerformanceMetricsData[] = [];
    
    // This would typically come from system monitoring
    const activeGames = await this.getActiveGames();
    
    for (const gameId of activeGames) {
      metrics.push({
        gameId,
        timestamp: new Date().toISOString(),
        responseTime: await this.getAverageResponseTime(gameId),
        memoryUsage: await this.getMemoryUsage(),
        cpuUsage: await this.getCpuUsage(),
        activeConnections: await this.getActiveConnections(gameId),
        eventsPerSecond: await this.getEventsPerSecond(gameId),
        errorRate: await this.getErrorRate(gameId),
        uptime: await this.getUptime(),
      });
    }

    return metrics;
  }

  async aggregateUserBehavior(userId: number, gameId: number): Promise<UserBehaviorData> {
    const sessionDuration = await this.getUserSessionDuration(userId, gameId);
    const actions = await this.getUserActions(userId, gameId);
    const actionsPerSession = actions.length;
    const averageActionTime = actions.length > 0 
      ? actions.reduce((sum, a) => sum + a.duration, 0) / actions.length 
      : 0;

    const preferredActions = this.calculatePreferredActions(actions);
    const riskTolerance = this.calculateRiskTolerance(userId, gameId);
    const strategicDepth = this.calculateStrategicDepth(userId, gameId);
    const socialInteraction = this.calculateSocialInteraction(userId, gameId);
    const engagementLevel = this.calculateEngagementLevel(userId, gameId);

    return {
      userId,
      gameId,
      sessionDuration,
      actionsPerSession,
      averageActionTime,
      preferredActions,
      riskTolerance,
      strategicDepth,
      socialInteraction,
      engagementLevel,
    };
  }

  async generatePredictions(gameId: number): Promise<PredictiveGameData> {
    const gameState = await this.gameRepository.getGameState(gameId);
    if (!gameState) {
      throw new Error(`Game ${gameId} not found`);
    }

    const predictedWinner = await this.predictWinner(gameId);
    const winProbability = await this.calculateWinProbability(gameId);
    const estimatedGameDuration = await this.estimateGameDuration(gameId);
    const predictedGameEndTime = new Date(Date.now() + estimatedGameDuration * 1000).toISOString();
    
    const riskFactors = await this.calculateRiskFactors(gameId);
    const recommendations = await this.generateRecommendations(gameId);

    return {
      gameId,
      predictedWinner,
      winProbability,
      estimatedGameDuration,
      predictedGameEndTime,
      riskFactors,
      recommendations,
    };
  }

  async updateAggregationConfig(config: AggregationConfig): Promise<void> {
    this.config = { ...this.config, ...config };
    await this.redisClient.set('aggregation:config', JSON.stringify(this.config));
  }

  // Helper methods for data retrieval and calculations
  private async getPlayerProperties(gameId: number, playerId: number): Promise<any[]> {
    const allProperties = this.propertiesService.getAllProperties();
    const gameProperties = await this.gameRepository.getAllProperties(gameId);
    
    return allProperties.filter(property => 
      gameProperties[property.id.toString()] === playerId.toString()
    );
  }

  private async getPlayerRentCollected(gameId: number, playerId: number): Promise<number> {
    // This would be calculated from transaction history
    return 0;
  }

  private async getPlayerRentPaid(gameId: number, playerId: number): Promise<number> {
    // This would be calculated from transaction history
    return 0;
  }

  private async getPlayerTurnsInJail(gameId: number, playerId: number): Promise<number> {
    // This would be tracked in player data
    return 0;
  }

  private async getPlayerGetOutOfJailCard(gameId: number, playerId: number): Promise<boolean> {
    // This would be tracked in player data
    return false;
  }

  private async isPlayerEliminated(gameId: number, playerId: number): Promise<boolean> {
    // This would be tracked in player data
    return false;
  }

  private async getPlayerJoinedAt(gameId: number, playerId: number): Promise<string> {
    // This would be tracked in player data
    return new Date().toISOString();
  }

  private async getPlayerLastActiveAt(gameId: number, playerId: number): Promise<string> {
    // This would be tracked in player data
    return new Date().toISOString();
  }

  private async getPropertyHouses(gameId: number, propertyId: number): Promise<number> {
    // This would be tracked in property data
    return 0;
  }

  private async getPropertyHotels(gameId: number, propertyId: number): Promise<number> {
    // This would be tracked in property data
    return 0;
  }

  private async isPropertyMortgaged(gameId: number, propertyId: number): Promise<boolean> {
    // This would be tracked in property data
    return false;
  }

  private async isPropertyMonopoly(gameId: number, propertyId: number): Promise<boolean> {
    // This would be calculated based on ownership
    return false;
  }

  private async getPropertyRentCollected(gameId: number, propertyId: number): Promise<number> {
    // This would be calculated from transaction history
    return 0;
  }

  private async getPropertyLastRentCollectedAt(gameId: number, propertyId: number): Promise<string | undefined> {
    // This would be tracked in property data
    return undefined;
  }

  private async getGameTransactions(gameId: number): Promise<any[]> {
    // This would be retrieved from transaction storage
    return [];
  }

  private calculateMoneyDistribution(players: AggregatedPlayerData[]): any {
    const moneyValues = players.map(p => p.money).sort((a, b) => a - b);
    const totalMoney = moneyValues.reduce((sum, money) => sum + money, 0);
    
    return {
      richestPlayer: players.find(p => p.money === Math.max(...moneyValues))?.userId || 0,
      poorestPlayer: players.find(p => p.money === Math.min(...moneyValues))?.userId || 0,
      averageMoney: totalMoney / players.length,
      medianMoney: moneyValues[Math.floor(moneyValues.length / 2)],
      moneyGiniCoefficient: this.calculateGiniCoefficient(moneyValues),
    };
  }

  private calculatePropertyDistribution(players: AggregatedPlayerData[]): any {
    const propertyCounts = players.map(p => p.propertyCount).sort((a, b) => a - b);
    
    return {
      mostPropertiesPlayer: players.find(p => p.propertyCount === Math.max(...propertyCounts))?.userId || 0,
      leastPropertiesPlayer: players.find(p => p.propertyCount === Math.min(...propertyCounts))?.userId || 0,
      averageProperties: propertyCounts.reduce((sum, count) => sum + count, 0) / players.length,
      propertyGiniCoefficient: this.calculateGiniCoefficient(propertyCounts),
    };
  }

  private calculateGiniCoefficient(values: number[]): number {
    if (values.length === 0) return 0;
    
    const sorted = values.sort((a, b) => a - b);
    const n = sorted.length;
    const sum = sorted.reduce((acc, val) => acc + val, 0);
    
    let gini = 0;
    for (let i = 0; i < n; i++) {
      gini += (2 * (i + 1) - n - 1) * sorted[i];
    }
    
    return gini / (n * sum);
  }

  // Additional helper methods would be implemented here...
  // These are placeholder implementations that would need to be connected to actual data sources

  private async getGameStartTime(gameId: number): Promise<string | null> {
    return null;
  }

  private async getGameEndTime(gameId: number): Promise<string | null> {
    return null;
  }

  private async getGameTotalTurns(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTotalDiceRolls(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTotalPropertiesBought(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTotalPropertiesSold(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTotalRentTransactions(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTotalChanceCards(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTotalJailEvents(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameTurnDurations(gameId: number): Promise<number[]> {
    return [];
  }

  private async getGameTurnNumber(gameId: number): Promise<number> {
    return 0;
  }

  private async getCurrentTurnStartTime(gameId: number): Promise<string | null> {
    return null;
  }

  private async getAvailableActions(gameId: number, playerId: number): Promise<string[]> {
    return [];
  }

  private async getGameEvents(gameId: number): Promise<any[]> {
    return [];
  }

  private calculateEventTrend(events: any[]): EventTrendData {
    return {
      eventsPerMinute: 0,
      eventsPerTurn: 0,
      mostActivePlayer: 0,
      mostFrequentEvent: '',
      eventDistribution: {},
    };
  }

  private async getActivePlayersCount(gameId: number): Promise<number> {
    return 0;
  }

  private async getGameStatus(gameId: number): Promise<string> {
    return '';
  }

  private async getActiveGames(): Promise<number[]> {
    return [];
  }

  private async getAverageResponseTime(gameId: number): Promise<number> {
    return 0;
  }

  private async getMemoryUsage(): Promise<number> {
    return 0;
  }

  private async getCpuUsage(): Promise<number> {
    return 0;
  }

  private async getActiveConnections(gameId: number): Promise<number> {
    return 0;
  }

  private async getEventsPerSecond(gameId: number): Promise<number> {
    return 0;
  }

  private async getErrorRate(gameId: number): Promise<number> {
    return 0;
  }

  private async getUptime(): Promise<number> {
    return 0;
  }

  private async getUserSessionDuration(userId: number, gameId: number): Promise<number> {
    return 0;
  }

  private async getUserActions(userId: number, gameId: number): Promise<any[]> {
    return [];
  }

  private calculatePreferredActions(actions: any[]): string[] {
    return [];
  }

  private calculateRiskTolerance(userId: number, gameId: number): number {
    return 0;
  }

  private calculateStrategicDepth(userId: number, gameId: number): number {
    return 0;
  }

  private calculateSocialInteraction(userId: number, gameId: number): number {
    return 0;
  }

  private calculateEngagementLevel(userId: number, gameId: number): number {
    return 0;
  }

  private async predictWinner(gameId: number): Promise<number> {
    return 0;
  }

  private async calculateWinProbability(gameId: number): Promise<Record<number, number>> {
    return {};
  }

  private async estimateGameDuration(gameId: number): Promise<number> {
    return 0;
  }

  private async calculateRiskFactors(gameId: number): Promise<RiskFactorData[]> {
    return [];
  }

  private async generateRecommendations(gameId: number): Promise<GameRecommendationData[]> {
    return [];
  }

  private async calculateFinalRankings(gameId: number): Promise<PlayerRankingData[]> {
    return [];
  }

  private async calculateGameMetrics(gameId: number): Promise<GameMetricsData> {
    return {
      totalTurns: 0,
      totalDiceRolls: 0,
      totalPropertiesBought: 0,
      totalPropertiesSold: 0,
      totalRentTransactions: 0,
      totalChanceCards: 0,
      totalJailEvents: 0,
      averageTurnDuration: 0,
      longestTurnDuration: 0,
      shortestTurnDuration: 0,
      gameEfficiency: 0,
      gameBalance: 0,
    };
  }

  private async calculatePlayerMetrics(gameId: number): Promise<PlayerMetricsData[]> {
    return [];
  }

  private async calculatePropertyMetrics(gameId: number): Promise<PropertyMetricsData[]> {
    return [];
  }

  private async calculateEconomicMetrics(gameId: number): Promise<EconomicMetricsData> {
    return {
      totalMoneyFlow: 0,
      averageTransactionSize: 0,
      moneyVelocity: 0,
      wealthConcentration: 0,
      economicBalance: 0,
      inflationRate: 0,
    };
  }
} 