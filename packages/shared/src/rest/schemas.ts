import { z } from "zod";

export const roomTypeSchema = z.enum(["one_to_one", "group"]);

export const createRoomSchema = z.object({
  name: z
    .string()
    .min(1, "Room name is required")
    .max(255, "Room name must be less than 255 characters"),
  description: z.string().optional(),
  type: roomTypeSchema.optional(),
});

export const updateRoomSchema = z.object({
  name: z
    .string()
    .min(1, "Room name is required")
    .max(255, "Room name must be less than 255 characters")
    .optional(),
  description: z.string().optional(),
});

export const joinRoomSchema = z.object({
  name: z
    .string()
    .min(1, "User name is required")
    .max(255, "User name must be less than 255 characters"),
});

export const roomIdParamSchema = z.object({
  roomId: z.string().uuid("Invalid room ID format"),
});

export const userIdParamSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
});

export type CreateRoomPayload = z.infer<typeof createRoomSchema>;
export type UpdateRoomPayload = z.infer<typeof updateRoomSchema>;
export type JoinRoomPayload = z.infer<typeof joinRoomSchema>;
export type RoomIdParams = z.infer<typeof roomIdParamSchema>;
export type UserIdParams = z.infer<typeof userIdParamSchema>;
