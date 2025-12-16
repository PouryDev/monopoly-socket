<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

# Monopoly Socket Server

A real-time WebSocket server for multiplayer Monopoly games built with NestJS, Socket.IO, and Redis.

## Features

- **Real-time Game Management**: Create, join, and manage multiplayer Monopoly games
- **Complete Game Logic**: Dice rolling, property buying/selling, rent collection, chance cards
- **Player State Management**: Track money, positions, jail status, and property ownership
- **Turn-based Gameplay**: Proper turn management with validation
- **Property Trading**: Trade properties between players
- **Chance Cards**: Random events that affect player money, position, or jail status
- **Redis Persistence**: Game state persisted in Redis for reliability
- **CORS Support**: Cross-origin requests enabled for web clients

## Game Mechanics

### Properties
The game includes 22 properties with different costs and rent values:
- Brown properties (Mediterranean & Baltic Avenue): $60, $2-4 rent
- Light Blue properties (Oriental, Vermont, Connecticut): $100-120, $6-8 rent
- Pink properties (St. Charles, States, Virginia): $140-160, $10-12 rent
- Orange properties (St. James, Tennessee, New York): $180-200, $14-16 rent
- Red properties (Kentucky, Indiana, Illinois): $220-240, $18-20 rent
- Yellow properties (Atlantic, Ventnor, Marvin Gardens): $260-280, $22-24 rent
- Green properties (Pacific, North Carolina, Pennsylvania): $300-320, $26-28 rent
- Blue properties (Park Place, Boardwalk): $350-400, $35-50 rent

### Starting Conditions
- Each player starts with $1500
- All players start at position 0 (Go)
- Game board has 40 positions (0-39)

### Game Flow
1. **Game Creation**: Host creates a game and becomes the first player
2. **Joining**: Other players join the game
3. **Game Start**: Host starts the game when ready (minimum 2 players)
4. **Turns**: Players take turns rolling dice and making decisions
5. **Property Management**: Buy properties, pay rent, trade properties
6. **Chance Cards**: Random events that can affect money, position, or jail status

## Installation

### Prerequisites
- Node.js (v16 or higher)
- Redis server
- npm or yarn

### Setup
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start Redis server (make sure Redis is running on default port 6379)

4. Start the development server:
   ```bash
   npm run start:dev
   ```

The server will start on port 3000 by default.

## API Reference

### Socket Events

#### Client to Server Events

**createGame**
- **Data**: `{ gameId: number, hostUserId: number }`
- **Description**: Creates a new game with the specified host
- **Response**: `gameCreated` event

**joinGame**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Joins an existing game
- **Response**: `playerJoined` event

**startGame**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Starts the game (only host can start)
- **Response**: `gameStarted` event

**rollDice**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Rolls dice and moves player (only current player's turn)
- **Response**: `diceRolled` event

**buyProperty**
- **Data**: `{ gameId: number, userId: number, propertyId: number }`
- **Description**: Buys a property if available and player has enough money
- **Response**: `propertyBought` event

**endTurn**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Ends current player's turn and moves to next player
- **Response**: `turnChanged` event

**takeChance**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Draws a random chance card
- **Response**: `chanceCardDrawn` event

**tradeProperty**
- **Data**: `{ gameId: number, userId: number, propertyId: number, originUserId: number, targetUserId: number }`
- **Description**: Trades a property from one player to another
- **Response**: `propertyTraded` event

**leaveGame**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Leaves the game and removes player data
- **Response**: `playerLeft` or `gameEnded` event

**getGameState**
- **Data**: `{ gameId: number }`
- **Description**: Retrieves complete game state
- **Response**: `gameState` event

**reconnect**
- **Data**: `{ gameId: number, userId: number }`
- **Description**: Reconnects to a game after disconnection
- **Response**: None

#### Server to Client Events

**gameCreated**
- **Data**: `{ gameId: number, hostUserId: number, gameState: GameState }`
- **Description**: Emitted when a game is successfully created

**playerJoined**
- **Data**: `{ userId: number, gameState: GameState }`
- **Description**: Emitted when a new player joins the game

**gameStarted**
- **Data**: `{ gameState: GameState, currentPlayer: number }`
- **Description**: Emitted when the game starts

**diceRolled**
- **Data**: `{ userId: number, diceRoll: number, newPosition: number, property: Property | null }`
- **Description**: Emitted when a player rolls dice

**propertyAvailable**
- **Data**: `{ propertyId: number, propertyName: string, cost: number, userId: number }`
- **Description**: Emitted when a player lands on an unowned property

**propertyBought**
- **Data**: `{ userId: number, propertyId: number, propertyName: string, cost: number }`
- **Description**: Emitted when a property is purchased

**rentPaid**
- **Data**: `{ fromUser: number, toUser: number, propertyId: number, amount: number }`
- **Description**: Emitted when rent is paid

**turnChanged**
- **Data**: `{ currentPlayer: number, gameState: GameState }`
- **Description**: Emitted when the turn changes to a new player

**playerLeft**
- **Data**: `{ userId: number, gameState: GameState }`
- **Description**: Emitted when a player leaves the game

**gameEnded**
- **Data**: `{ gameId: number }`
- **Description**: Emitted when the game ends (no players remaining)

**chanceCardDrawn**
- **Data**: `{ userId: number, message: string, cardType: string }`
- **Description**: Emitted when a chance card is drawn

**propertyTraded**
- **Data**: `{ fromUser: number, toUser: number, propertyId: number }`
- **Description**: Emitted when a property is traded

**gameState**
- **Data**: `{ gameId: number, gameState: GameState, playerData: object, properties: object, propertiesList: Property[] }`
- **Description**: Emitted in response to getGameState request

**gameNotFound**
- **Data**: `{ gameId: number }`
- **Description**: Emitted when requesting game state for non-existent game

**playerInJail**
- **Data**: `{ userId: number }`
- **Description**: Emitted when a player tries to roll dice while in jail

### Data Structures

**GameState**
```typescript
interface GameState {
  status: 'waiting' | 'playing' | 'finished';
  currentPlayer: number;
  players: number[];
}
```

**Property**
```typescript
interface Property {
  id: number;
  name: string;
  cost: number;
  rent: number;
  color: string;
}
```

**PlayerData**
```typescript
interface PlayerData {
  money: number;
  position: number;
  inJail: boolean;
}
```

## Redis Data Structure

The server uses Redis to persist game state with the following key patterns:

- `game:state:{gameId}` - Game state (JSON string)
- `game:money:{gameId}` - Player money (Hash: userId -> amount)
- `game:positions:{gameId}` - Player positions (Hash: userId -> position)
- `game:properties:{gameId}` - Property ownership (Hash: propertyId -> userId)
- `game:jail:{gameId}` - Player jail status (Hash: userId -> 'true'/'false')

## Testing

### Using the Test Client

1. Start the server: `npm run start:dev`
2. Open `test-client.html` in a web browser
3. Connect to the server (default: http://localhost:3000)
4. Create or join a game and test the functionality

### Manual Testing

You can test the socket events using any WebSocket client or Socket.IO client library.

## Development

### Project Structure
```
src/
├── app.module.ts          # Main application module
├── main.ts               # Application entry point
├── game.gateway.ts       # WebSocket gateway for game logic
├── app.controller.ts      # HTTP controller (if needed)
├── app.service.ts         # Application service
└── test/                 # Test files
```

### Available Scripts

- `npm run start:dev` - Start development server with hot reload
- `npm run build` - Build the application
- `npm run start:prod` - Start production server
- `npm run test` - Run unit tests
- `npm run test:e2e` - Run end-to-end tests
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

### Environment Variables

- `PORT` - Server port (default: 3000)
- `REDIS_URL` - Redis connection URL (default: redis://localhost:6379)

## Deployment

### Docker Deployment

1. Build the Docker image:
   ```bash
   docker build -t monopoly-socket-server .
   ```

2. Run with Redis:
   ```bash
   docker run -p 3000:3000 --name monopoly-server monopoly-socket-server
   ```

### Production Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. Start the production server:
   ```bash
   npm run start:prod
   ```

3. Ensure Redis is running and accessible

### Environment Setup

For production deployment, consider:

- Using a managed Redis service (AWS ElastiCache, Redis Cloud, etc.)
- Setting up proper logging and monitoring
- Configuring CORS for your domain
- Setting up SSL/TLS for secure WebSocket connections

## Troubleshooting

### Common Issues

**Redis Connection Error**
- Ensure Redis server is running
- Check Redis connection URL in environment variables
- Verify Redis port (default: 6379)

**Socket Connection Issues**
- Check CORS configuration
- Verify server URL in client
- Ensure firewall allows WebSocket connections

**Game State Issues**
- Check Redis memory usage
- Verify Redis persistence settings
- Monitor Redis connection pool

### Debug Mode

Enable debug logging by setting the environment variable:
```bash
DEBUG=socket.io:* npm run start:dev
```

### Performance Monitoring

Monitor the following metrics:
- Socket connection count
- Redis memory usage
- Game state size
- Response times for game actions

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review the API documentation
3. Open an issue on GitHub
4. Check the test client for examples

## Roadmap

Future enhancements planned:
- [ ] Multiple game rooms support
- [ ] Spectator mode
- [ ] Game history and replays
- [ ] Advanced property management (houses, hotels)
- [ ] Bankruptcy and game end conditions
- [ ] Chat functionality
- [ ] Game statistics and leaderboards
- [ ] Mobile app support
