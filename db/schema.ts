import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const players = sqliteTable("players", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  birthDate: text("birth_date").notNull(),
  cardKey: text("card_key").notNull(),
  affiliation: text("affiliation").notNull(),
  proofKey: text("proof_key"),
  position: text("position").notNull(),
  status: text("status").notNull().default("pending"),
  payment: text("payment").notNull().default("pending"),
  teamId: text("team_id"),
  createdAt: text("created_at").notNull(),
}, (t) => [uniqueIndex("players_phone_unique").on(t.phone)]);

export const teams = sqliteTable("teams", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  groupName: text("group_name"),
  captainId: text("captain_id"),
  payment: text("payment").notNull().default("pending"),
});

export const fixtures = sqliteTable("fixtures", {
  id: text("id").primaryKey(),
  homeId: text("home_id").notNull(),
  awayId: text("away_id").notNull(),
  stage: text("stage").notNull().default("groups"),
  kickoff: text("kickoff"),
  venue: text("venue"),
  homeScore: integer("home_score"),
  awayScore: integer("away_score"),
  status: text("status").notNull().default("scheduled"),
});

export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  fixtureId: text("fixture_id").notNull(),
  playerId: text("player_id").notNull(),
  count: integer("count").notNull().default(1),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
});

export const supervisor = sqliteTable("supervisor", {
  id: integer("id").primaryKey(),
  username: text("username").notNull(),
  passwordSalt: text("password_salt").notNull(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: text("locked_until"),
  createdAt: text("created_at").notNull(),
});

export const supervisorSessions = sqliteTable("supervisor_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  expiresAt: text("expires_at").notNull(),
});

export const drawDraft = sqliteTable("draw_draft", {
  id: integer("id").primaryKey(),
  nonce: text("nonce").notNull(),
  payload: text("payload").notNull(),
  createdAt: text("created_at").notNull(),
});
