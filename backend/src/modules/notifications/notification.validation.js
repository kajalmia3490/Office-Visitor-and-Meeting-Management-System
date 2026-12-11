import { z } from "zod";
import { NOTIFICATION_TYPES } from "../../config/constants.js";
import {
  optionalBooleanString,
  idParams,
  paginationQuery,
} from "../../utils/validators.js";

export const listNotificationsSchema = {
  query: z.object({
    ...paginationQuery,
    isRead: optionalBooleanString,
    type: z.enum(Object.values(NOTIFICATION_TYPES)).optional(),
  }),
};

export const unreadNotificationsSchema = {
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const notificationIdSchema = { params: idParams };
