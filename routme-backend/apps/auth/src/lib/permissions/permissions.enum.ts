import { Role } from '../enum/role.enum';

export enum Permission {
  // User Management
  USER_READ = 'user:read',
  USER_CREATE = 'user:create',
  USER_UPDATE = 'user:update',
  USER_DELETE = 'user:delete',
  USER_VERIFY = 'user:verify',
  
  // Profile Management
  PROFILE_READ = 'profile:read',
  PROFILE_UPDATE = 'profile:update',
  PROFILE_DELETE = 'profile:delete',
  
  // Vehicle Management
  VEHICLE_READ = 'vehicle:read',
  VEHICLE_CREATE = 'vehicle:create',
  VEHICLE_UPDATE = 'vehicle:update',
  VEHICLE_DELETE = 'vehicle:delete',
  VEHICLE_PUBLISH = 'vehicle:publish',
  VEHICLE_UNPUBLISH = 'vehicle:unpublish',
  
  // Booking Management
  BOOKING_READ = 'booking:read',
  BOOKING_CREATE = 'booking:create',
  BOOKING_UPDATE = 'booking:update',
  BOOKING_DELETE = 'booking:delete',
  BOOKING_APPROVE = 'booking:approve',
  BOOKING_REJECT = 'booking:reject',
  BOOKING_CANCEL = 'booking:cancel',
  
  // Review Management
  REVIEW_READ = 'review:read',
  REVIEW_CREATE = 'review:create',
  REVIEW_UPDATE = 'review:update',
  REVIEW_DELETE = 'review:delete',
  REVIEW_MODERATE = 'review:moderate',
  
  // Chat Management
  CHAT_READ = 'chat:read',
  CHAT_SEND = 'chat:send',
  CHAT_MODERATE = 'chat:moderate',
  CHAT_DELETE = 'chat:delete',
  
  // Notification Management
  NOTIFICATION_READ = 'notification:read',
  NOTIFICATION_SEND = 'notification:send',
  NOTIFICATION_DELETE = 'notification:delete',
  
  // Admin Operations
  ADMIN_ACCESS = 'admin:access',
  ADMIN_USERS = 'admin:users',
  ADMIN_VEHICLES = 'admin:vehicles',
  ADMIN_BOOKINGS = 'admin:bookings',
  ADMIN_REPORTS = 'admin:reports',
  ADMIN_SETTINGS = 'admin:settings',
  
  // System Operations
  SYSTEM_CONFIG = 'system:config',
  SYSTEM_LOGS = 'system:logs',
  SYSTEM_BACKUP = 'system:backup',
  SYSTEM_RESTORE = 'system:restore',
}

export enum PermissionGroup {
  USER_MANAGEMENT = 'user_management',
  VEHICLE_MANAGEMENT = 'vehicle_management',
  BOOKING_MANAGEMENT = 'booking_management',
  REVIEW_MANAGEMENT = 'review_management',
  CHAT_MANAGEMENT = 'chat_management',
  NOTIFICATION_MANAGEMENT = 'notification_management',
  ADMIN_OPERATIONS = 'admin_operations',
  SYSTEM_OPERATIONS = 'system_operations',
}

// Define user permissions first
const USER_PERMISSIONS = [
  Permission.USER_READ,
  Permission.PROFILE_READ,
  Permission.PROFILE_UPDATE,
  Permission.VEHICLE_READ,
  Permission.BOOKING_READ,
  Permission.BOOKING_CREATE,
  Permission.BOOKING_UPDATE,
  Permission.BOOKING_CANCEL,
  Permission.REVIEW_READ,
  Permission.REVIEW_CREATE,
  Permission.REVIEW_UPDATE,
  Permission.CHAT_READ,
  Permission.CHAT_SEND,
  Permission.NOTIFICATION_READ,
];

// Define admin permissions
const ADMIN_PERMISSIONS = [
  ...USER_PERMISSIONS,
  Permission.ADMIN_ACCESS,
  Permission.ADMIN_USERS,
  Permission.ADMIN_VEHICLES,
  Permission.ADMIN_BOOKINGS,
  Permission.ADMIN_REPORTS,
  Permission.USER_VERIFY,
  Permission.VEHICLE_PUBLISH,
  Permission.VEHICLE_UNPUBLISH,
  Permission.BOOKING_APPROVE,
  Permission.BOOKING_REJECT,
  Permission.REVIEW_MODERATE,
  Permission.CHAT_MODERATE,
  Permission.NOTIFICATION_SEND,
];

// Define superadmin permissions
const SUPERADMIN_PERMISSIONS = [
  ...ADMIN_PERMISSIONS,
  Permission.ADMIN_SETTINGS,
  Permission.SYSTEM_CONFIG,
  Permission.SYSTEM_LOGS,
  Permission.SYSTEM_BACKUP,
  Permission.SYSTEM_RESTORE,
  Permission.USER_DELETE,
  Permission.VEHICLE_DELETE,
  Permission.BOOKING_DELETE,
  Permission.REVIEW_DELETE,
  Permission.CHAT_DELETE,
  Permission.NOTIFICATION_DELETE,
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.USER]: USER_PERMISSIONS,
  [Role.ADMIN]: ADMIN_PERMISSIONS,
  [Role.SUPERADMIN]: SUPERADMIN_PERMISSIONS,
};
