# RabbitMQ Events Documentation

This document describes the events published to RabbitMQ for game state tracking and analytics.

## Exchange Configuration

- **Exchange Name**: `monopoly.game.events`
- **Exchange Type**: `topic`
- **URI**: `amqp://admin:admin@rabbitmq:5672`

## Event Structure

All events follow this structure:
```json
{
  "type": "event_type",
  "gameId": 123,
  "userId": 456,
  "timestamp": "2024-01-01T12:00:00.000Z",
  "data": {
    // Event-specific data
  }
}
```

## Event Types

### Game Lifecycle Events

#### `game_created`
- **Routing Key**: `game.event.game_created`
- **Description**: Published when a new game is created
- **Data**: `{ gameState }`

#### `player_joined`
- **Routing Key**: `game.event.player_joined`
- **Description**: Published when a player joins a game
- **Data**: `{ gameState }`

#### `game_started`
- **Routing Key**: `game.event.game_started`
- **Description**: Published when a game starts
- **Data**: `{ gameState }`

#### `player_left`
- **Routing Key**: `game.event.player_left`
- **Description**: Published when a player leaves a game
- **Data**: `{ gameState }`

#### `game_ended`
- **Routing Key**: `game.event.game_ended`
- **Description**: Published when a game ends
- **Data**: `{}`

### Game Action Events

#### `dice_rolled`
- **Routing Key**: `game.event.dice_rolled`
- **Description**: Published when a player rolls dice
- **Data**: `{ diceResult }`
  ```json
  {
    "diceRoll": 6,
    "newPosition": 6,
    "property": { "id": 6, "name": "Oriental Avenue", ... },
    "getsAnotherTurn": true
  }
  ```

#### `property_bought`
- **Routing Key**: `game.event.property_bought`
- **Description**: Published when a player buys a property
- **Data**: `{ propertyData }`
  ```json
  {
    "propertyId": 6,
    "propertyName": "Oriental Avenue",
    "cost": 100
  }
  ```

#### `rent_paid`
- **Routing Key**: `game.event.rent_paid`
- **Description**: Published when rent is paid
- **Data**: `{ toUserId, rentData }`
  ```json
  {
    "toUserId": 456,
    "rentData": {
      "propertyId": 6,
      "amount": 6
    }
  }
  ```

#### `turn_changed`
- **Routing Key**: `game.event.turn_changed`
- **Description**: Published when turn changes to next player
- **Data**: `{ toUserId, gameState }`

#### `property_traded`
- **Routing Key**: `game.event.property_traded`
- **Description**: Published when properties are traded
- **Data**: `{ toUserId, propertyData }`
  ```json
  {
    "toUserId": 456,
    "propertyData": {
      "propertyId": 6
    }
  }
  ```

#### `chance_card_drawn`
- **Routing Key**: `game.event.chance_card_drawn`
- **Description**: Published when a chance card is drawn
- **Data**: `{ cardData }`
  ```json
  {
    "cardData": {
      "type": "money",
      "amount": 200,
      "message": "Bank pays you $200"
    }
  }
  ```

#### `player_in_jail`
- **Routing Key**: `game.event.player_in_jail`
- **Description**: Published when a player is sent to jail
- **Data**: `{}`

## Consumer Implementation

To consume these events, create a consumer that:

1. **Connects to RabbitMQ** with the same exchange configuration
2. **Binds to routing keys** for events you want to process
3. **Processes events** and stores them in your database
4. **Handles errors** gracefully

### Example Consumer Setup

```javascript
// Connect to RabbitMQ
const connection = await amqp.connect('amqp://admin:admin@localhost:5672');
const channel = await connection.createChannel();

// Declare exchange
await channel.assertExchange('monopoly.game.events', 'topic', { durable: true });

// Create queue
const queue = await channel.assertQueue('game-events-queue', { durable: true });

// Bind to all game events
await channel.bindQueue(queue.queue, 'monopoly.game.events', 'game.event.*');

// Consume messages
channel.consume(queue.queue, (msg) => {
  const event = JSON.parse(msg.content.toString());
  console.log('Received event:', event);
  
  // Process event and store in database
  processEvent(event);
  
  channel.ack(msg);
});
```

## Environment Variables

Set these environment variables for RabbitMQ connection:

```bash
RABBITMQ_URI=amqp://admin:admin@rabbitmq:5672
```

## Docker Setup

The RabbitMQ service is included in `docker-compose.yml`:

```yaml
rabbitmq:
  image: rabbitmq:3-management-alpine
  ports:
    - "5672:5672"
    - "15672:15672"  # Management UI
  environment:
    - RABBITMQ_DEFAULT_USER=admin
    - RABBITMQ_DEFAULT_PASS=admin
```

Access the RabbitMQ Management UI at: `http://localhost:15672` 