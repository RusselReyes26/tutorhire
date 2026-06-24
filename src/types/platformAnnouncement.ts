export type AnnouncementAudience = 'student' | 'tutor' | 'parent' | 'all'

export interface PlatformAnnouncement {
  id: string
  title: string
  body: string
  audience: AnnouncementAudience
  createdAt: string
  createdBy: string
  createdByName: string
}

export interface CreatePlatformAnnouncementInput {
  title: string
  body: string
  audience: AnnouncementAudience
  createdBy: string
  createdByName: string
}
