### Database Models

The application relies on eight core Django models. Each model represents a specific part of the application's business logic.

All core models use an automatically generated `BigAutoField` as their primary key.

#### User — `core_user`

Extends Django's `AbstractUser` model to support email-based authentication, profile customization and online presence tracking.

| Field | Django field type | Description |
|---|---|---|
| `username` | CharField(30) | Unique username |
| `email` | EmailField | Unique email address used for authentication |
| `password` | CharField (inherited) | Hashed password managed by Django |
| `avatar` | ImageField | Path to the uploaded profile image |
| `last_seen` | DateTimeField, nullable | Timestamp of the latest general heartbeat |
| `date_joined` | DateTimeField (inherited) | Account registration date |
| `created_at` | DateTimeField | Record creation date |
| `updated_at` | DateTimeField | Last record update |

The user's online status is computed dynamically from the `last_seen` timestamp rather than stored as a separate boolean field.

A custom user manager handles account creation, email normalization and password hashing through Django's authentication system.

#### Friendship — `core_friendship`

Represents a friendship request or relationship between two users.

| Field | Django field type | Description |
|---|---|---|
| `requester` | ForeignKey(User) | User initiating the friendship request |
| `addressee` | ForeignKey(User) | User receiving the friendship request |
| `status` | CharField(20) | Current relationship status |
| `created_at` | DateTimeField | Request creation date |
| `updated_at` | DateTimeField | Last relationship update |

Defined statuses: `PENDING`, `ACCEPTED`, `REJECTED` and `BLOCKED`.

#### Party — `core_party`

Represents a multiplayer lobby containing up to two players. A party manages player association, in-game presence and rematch requests independently from individual game rounds.

| Field | Django field type | Description |
|---|---|---|
| `player_1` | ForeignKey(User) | First player |
| `player_2` | ForeignKey(User), nullable | Second player |
| `status` | CharField(20) | Current party lifecycle status |
| `player_1_last_seen_at` | DateTimeField, nullable | First player's latest in-game heartbeat |
| `player_2_last_seen_at` | DateTimeField, nullable | Second player's latest in-game heartbeat |
| `player_1_wants_rematch` | BooleanField | First player's rematch request |
| `player_2_wants_rematch` | BooleanField | Second player's rematch request |
| `created_at` | DateTimeField | Party creation date |
| `updated_at` | DateTimeField | Last party update |

Available statuses: `WAITING`, `PLAYING`, `REMATCH` and `CLOSED`.

The second player is nullable because a party may initially contain only one player waiting for an opponent through matchmaking.

#### GameSession — `core_gamesession`

Represents an individual Tic-Tac-Toe round within a party. Multiple game sessions can belong to the same party, allowing players to play consecutive rounds through the rematch system.

| Field | Django field type | Description |
|---|---|---|
| `party` | ForeignKey(Party) | Parent multiplayer party |
| `x_player_slot` | PositiveSmallIntegerField | Player slot assigned to symbol X |
| `board` | CharField(9) | Current board representation |
| `current_turn` | CharField(1) | Symbol of the player whose turn it is |
| `status` | CharField(20) | Current game session status |
| `winner_slot` | PositiveSmallIntegerField, nullable | Winning player slot, if applicable |
| `result` | CharField(20) | Final game result |
| `started_at` | DateTimeField | Game start timestamp |
| `ended_at` | DateTimeField, nullable | Game end timestamp |
| `updated_at` | DateTimeField | Last game state update |

Available statuses: `RUNNING` and `FINISHED`.

Available results: `X_WIN`, `O_WIN`, `DRAW` and `FORFEIT`.

The board is represented by a nine-character string containing `X`, `O` or `.` for empty cells.

#### ChatConversation — `core_chatconversation`

Represents a chat conversation. The current implementation supports a single general conversation.

| Field | Django field type | Description |
|---|---|---|
| `type` | CharField(20) | Unique conversation type |
| `name` | CharField(100) | Optional conversation name |
| `created_at` | DateTimeField | Conversation creation date |
| `updated_at` | DateTimeField | Last conversation update |

The general conversation is initialized through a Django data migration.

#### ChatConversationMember — `core_chatconversationmember`

Acts as an association table between users and chat conversations.

| Field | Django field type | Description |
|---|---|---|
| `conversation` | ForeignKey(ChatConversation) | Associated conversation |
| `user` | ForeignKey(User) | Conversation member |
| `joined_at` | DateTimeField | Membership creation date |
| `last_read_at` | DateTimeField, nullable | Last recorded reading timestamp |

#### ChatMessage — `core_chatmessage`

Stores messages exchanged within a chat conversation.

| Field | Django field type | Description |
|---|---|---|
| `conversation` | ForeignKey(ChatConversation) | Conversation containing the message |
| `sender` | ForeignKey(User) | Message author |
| `content` | TextField | Message content |
| `created_at` | DateTimeField | Message creation date |
| `updated_at` | DateTimeField | Last message update |

#### LoginActivity — `core_loginactivity`

Records user login activity for analytical purposes.

| Field | Django field type | Description |
|---|---|---|
| `user` | ForeignKey(User) | Associated user |
| `created_at` | DateTimeField | Login timestamp |

A composite database index on `user` and `created_at` supports efficient retrieval of login activity within a given date range.

### Database Relationships

| Relationship | Cardinality | Description |
|---|---|---|
| User → Friendship (requester) | One-to-many | A user can send multiple friendship requests |
| User → Friendship (addressee) | One-to-many | A user can receive multiple friendship requests |
| User → Party (player_1) | One-to-many | A user can occupy the first player slot in multiple parties |
| User → Party (player_2) | One-to-many, optional player slot | A user can occupy the second player slot in multiple parties |
| Party → GameSession | One-to-many | A party can contain multiple game rounds |
| User → ChatConversationMember | One-to-many | A user can have conversation memberships |
| ChatConversation → ChatConversationMember | One-to-many | A conversation can contain multiple members |
| ChatConversation → ChatMessage | One-to-many | A conversation can contain multiple messages |
| User → ChatMessage | One-to-many | A user can send multiple messages |
| User → LoginActivity | One-to-many | A user can have multiple recorded login events |

The relationship between users and chat conversations is implemented through the `ChatConversationMember` association model.

### Database Integrity Constraints

Database constraints are used alongside application-level validation to maintain data consistency and prevent invalid relationships.

| Constraint | Model | Purpose |
|---|---|---|
| Unique username | User | Prevents duplicate usernames |
| Unique email | User | Prevents duplicate email addresses |
| `unique_friendship_request` | Friendship | Prevents duplicate friendship requests for the same ordered pair of users |
| `friendship_different_users` | Friendship | Prevents users from creating friendship requests addressed to themselves |
| `party_different_players` | Party | Prevents the same user from occupying both player slots |
| `session_valid_x_slot` | GameSession | Restricts the X player slot to 1 or 2 |
| `session_valid_winner_slot` | GameSession | Restricts the winner slot to 1, 2 or NULL |
| Unique conversation type | ChatConversation | Ensures that only one conversation exists for each conversation type |
| `unique_conversation_member` | ChatConversationMember | Prevents duplicate memberships in the same conversation |

### Referential Integrity

Foreign keys maintain the relationships between application models.

Django's `CASCADE` deletion behavior is used for dependent records such as friendships, game parties, game sessions, conversation memberships and login activities.

Chat messages use `PROTECT` for their sender relationship, preventing the deletion of a user while messages referencing that user still exist.

### Database Design Choices

Several design decisions were made to keep the database consistent and adapted to the application's requirements:

- Separation of multiplayer parties and individual game sessions, allowing multiple rounds and rematches without duplicating player associations.
- Direct player references within the Party model, since Tic-Tac-Toe requires a maximum of two players.
- Separate timestamps for general online presence and in-game activity.
- Dedicated login activity records to preserve historical data for analytics.
- Database-level constraints combined with application-level business rules.
- A composite index to optimize date-based login activity queries.
- Django migrations to maintain and reproduce the database structure across development, testing and deployment environments.