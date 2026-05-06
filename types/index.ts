import type { Task, User, Team, Membership, Attachment, TaskStatus, TaskPriority, MemberRole } from "@prisma/client";

export type { Task, User, Team, Membership, Attachment, TaskStatus, TaskPriority, MemberRole };

export type SafeUser = Omit<User, "passwordHash">;

export type TaskWithOwner = Task & { owner: SafeUser };

export type TaskWithRelations = Task & {
  owner: SafeUser;
  team: Team | null;
  attachments: Attachment[];
};

export type TeamWithMembers = Team & {
  memberships: (Membership & { user: SafeUser })[];
  owner: SafeUser;
};

export type MembershipWithUser = Membership & { user: SafeUser };

export type AttachmentWithUploader = Attachment & { uploadedBy: SafeUser };

export interface ApiError {
  error: string;
}

export interface ApiSuccess<T> {
  data: T;
}
