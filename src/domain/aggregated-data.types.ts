import { GameState } from '../repositories/game.repository';
import { Property } from '../game/properties.service';

// ============================================================================
// REAL-TIME GAME STATE AGGREGATION
// ============================================================================

export interface AggregatedGameState {
  gameId: number;
  gameState: GameState;
  players: AggregatedPlayerData[];
  properties: AggregatedPropertyData[];
  economy: GameEconomyData;
  statistics: GameStatisticsData;
  currentTurn: AggregatedTurnData;
  lastUpdated: string;
}

export interface AggregatedPlayerData {
  userId: number;
  username: string;
  money: number;
  netWorth: number;
  position: number;
  inJail: boolean;
  turnsInJail: number;
  hasGetOutOfJailCard: boolean;
  hasRolled: boolean;
  isCurrentTurn: boolean;
  properties: Property[];
  propertyCount: number;
  totalPropertyValue: number;
  totalRentCollected: number;
  totalRentPaid: number;
  isBankrupt: boolean;
  isEliminated: boolean;
  joinedAt: string;
  lastActiveAt: string;
}

export interface AggregatedPropertyData {
  propertyId: number;
  name: string;
  type: string;
  position: number;
  colorGroup: string;
  price: number;
  rent: number;
  monopolyRent: number;
  rentPerHouse: number;
  hotelRent: number;
  housePrice: number;
  hotelPrice: number;
  mortgageValue: number;
  ownerId?: number;
  ownerUsername?: string;
  houses: number;
  hotels: number;
  isMortgaged: boolean;
  isMonopoly: boolean;
  canBuildHouses: boolean;
  canBuildHotels: boolean;
  canMortgage: boolean;
  canUnmortgage: boolean;
  totalRentCollected: number;
  lastRentCollectedAt?: string;
}

export interface GameEconomyData {
  totalMoneyInGame: number;
  totalProperties: number;
  totalHouses: number;
  totalHotels: number;
  totalMortgaged: number;
  totalTransactions: number;
  averageTransaction: number;
  largestTransaction: number;
  smallestTransaction: number;
  moneyDistribution: MoneyDistributionData;
  propertyDistribution: PropertyDistributionData;
}

export interface MoneyDistributionData {
  richestPlayer: number;
  poorestPlayer: number;
  averageMoney: number;
  medianMoney: number;
  moneyGiniCoefficient: number;
}

export interface PropertyDistributionData {
  mostPropertiesPlayer: number;
  leastPropertiesPlayer: number;
  averageProperties: number;
  propertyGiniCoefficient: number;
}

export interface GameStatisticsData {
  gameDuration: number; // in seconds
  totalTurns: number;
  totalDiceRolls: number;
  totalPropertiesBought: number;
  totalPropertiesSold: number;
  totalRentTransactions: number;
  totalChanceCards: number;
  totalJailEvents: number;
  averageTurnDuration: number;
  longestTurnDuration: number;
  shortestTurnDuration: number;
}

export interface AggregatedTurnData {
  currentPlayerId: number;
  currentPlayerUsername: string;
  turnNumber: number;
  turnStartTime: string;
  turnDuration: number;
  hasRolled: boolean;
  canEndTurn: boolean;
  availableActions: string[];
}

// ============================================================================
// ANALYTICS AGGREGATION
// ============================================================================

export interface GameAnalyticsData {
  gameId: number;
  gameStartTime: string;
  gameEndTime?: string;
  duration: number;
  playerCount: number;
  winnerId?: number;
  winnerUsername?: string;
  finalRankings: PlayerRankingData[];
  gameMetrics: GameMetricsData;
  playerMetrics: PlayerMetricsData[];
  propertyMetrics: PropertyMetricsData[];
  economicMetrics: EconomicMetricsData;
}

export interface PlayerRankingData {
  rank: number;
  userId: number;
  username: string;
  finalMoney: number;
  finalNetWorth: number;
  propertiesOwned: number;
  totalRentCollected: number;
  totalRentPaid: number;
  turnsPlayed: number;
  diceRolls: number;
  jailTime: number;
  chanceCardsDrawn: number;
}

export interface GameMetricsData {
  totalTurns: number;
  totalDiceRolls: number;
  totalPropertiesBought: number;
  totalPropertiesSold: number;
  totalRentTransactions: number;
  totalChanceCards: number;
  totalJailEvents: number;
  averageTurnDuration: number;
  longestTurnDuration: number;
  shortestTurnDuration: number;
  gameEfficiency: number; // 0-1 score
  gameBalance: number; // 0-1 score
}

export interface PlayerMetricsData {
  userId: number;
  username: string;
  turnsPlayed: number;
  diceRolls: number;
  averageDiceRoll: number;
  propertiesBought: number;
  propertiesSold: number;
  totalRentCollected: number;
  totalRentPaid: number;
  jailTime: number;
  chanceCardsDrawn: number;
  moneyEfficiency: number; // money gained / money spent
  propertyEfficiency: number; // property value / money spent
  strategicScore: number; // 0-1 score
}

export interface PropertyMetricsData {
  propertyId: number;
  name: string;
  totalRentCollected: number;
  averageRentPerTurn: number;
  rentCollectionRate: number; // percentage of times rent was collected
  developmentLevel: number; // 0-5 (0=no houses, 5=hotel)
  investmentReturn: number; // total rent / property cost
  popularity: number; // how often players land on it
}

export interface EconomicMetricsData {
  totalMoneyFlow: number;
  averageTransactionSize: number;
  moneyVelocity: number; // money changing hands per turn
  wealthConcentration: number; // Gini coefficient
  economicBalance: number; // 0-1 score
  inflationRate: number; // money creation/destruction
}

// ============================================================================
// REAL-TIME EVENT AGGREGATION
// ============================================================================

export interface RealTimeEventAggregation {
  gameId: number;
  timestamp: string;
  eventType: string;
  eventCount: number;
  lastEventTime: string;
  eventTrend: EventTrendData;
  activePlayers: number;
  gameStatus: string;
}

export interface EventTrendData {
  eventsPerMinute: number;
  eventsPerTurn: number;
  mostActivePlayer: number;
  mostFrequentEvent: string;
  eventDistribution: Record<string, number>;
}

// ============================================================================
// PERFORMANCE AGGREGATION
// ============================================================================

export interface PerformanceMetricsData {
  gameId: number;
  timestamp: string;
  responseTime: number;
  memoryUsage: number;
  cpuUsage: number;
  activeConnections: number;
  eventsPerSecond: number;
  errorRate: number;
  uptime: number;
}

// ============================================================================
// USER BEHAVIOR AGGREGATION
// ============================================================================

export interface UserBehaviorData {
  userId: number;
  gameId: number;
  sessionDuration: number;
  actionsPerSession: number;
  averageActionTime: number;
  preferredActions: string[];
  riskTolerance: number; // 0-1 score
  strategicDepth: number; // 0-1 score
  socialInteraction: number; // 0-1 score
  engagementLevel: number; // 0-1 score
}

// ============================================================================
// PREDICTIVE ANALYTICS
// ============================================================================

export interface PredictiveGameData {
  gameId: number;
  predictedWinner: number;
  winProbability: Record<number, number>;
  estimatedGameDuration: number;
  predictedGameEndTime: string;
  riskFactors: RiskFactorData[];
  recommendations: GameRecommendationData[];
}

export interface RiskFactorData {
  playerId: number;
  riskLevel: 'low' | 'medium' | 'high';
  riskFactors: string[];
  bankruptcyProbability: number;
  recoveryProbability: number;
}

export interface GameRecommendationData {
  type: 'strategy' | 'action' | 'warning';
  targetPlayer: number;
  message: string;
  priority: 'low' | 'medium' | 'high';
  confidence: number;
}

// ============================================================================
// AGGREGATION CONFIGURATION
// ============================================================================

export interface AggregationConfig {
  updateInterval: number; // milliseconds
  retentionPeriod: number; // milliseconds
  batchSize: number;
  enableRealTime: boolean;
  enableAnalytics: boolean;
  enablePredictions: boolean;
  enablePerformance: boolean;
  enableUserBehavior: boolean;
}

// ============================================================================
// AGGREGATION SERVICE INTERFACES
// ============================================================================

export interface AggregationService {
  aggregateGameState(gameId: number): Promise<AggregatedGameState>;
  aggregateAnalytics(gameId: number): Promise<GameAnalyticsData>;
  aggregateRealTimeEvents(gameId: number): Promise<RealTimeEventAggregation>;
  aggregatePerformanceMetrics(): Promise<PerformanceMetricsData[]>;
  aggregateUserBehavior(userId: number, gameId: number): Promise<UserBehaviorData>;
  generatePredictions(gameId: number): Promise<PredictiveGameData>;
  updateAggregationConfig(config: AggregationConfig): Promise<void>;
}

export interface AggregationRepository {
  saveAggregatedGameState(data: AggregatedGameState): Promise<void>;
  saveGameAnalytics(data: GameAnalyticsData): Promise<void>;
  saveRealTimeEvents(data: RealTimeEventAggregation): Promise<void>;
  savePerformanceMetrics(data: PerformanceMetricsData): Promise<void>;
  saveUserBehavior(data: UserBehaviorData): Promise<void>;
  savePredictions(data: PredictiveGameData): Promise<void>;
  
  getAggregatedGameState(gameId: number): Promise<AggregatedGameState | null>;
  getGameAnalytics(gameId: number): Promise<GameAnalyticsData | null>;
  getRealTimeEvents(gameId: number): Promise<RealTimeEventAggregation | null>;
  getPerformanceMetrics(gameId: number): Promise<PerformanceMetricsData[]>;
  getUserBehavior(userId: number, gameId: number): Promise<UserBehaviorData | null>;
  getPredictions(gameId: number): Promise<PredictiveGameData | null>;
  
  deleteOldData(retentionPeriod: number): Promise<void>;
} 