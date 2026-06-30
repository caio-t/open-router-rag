# Campaign Status Flow

A campaign goes through these statuses:
- DRAFT: Just created, not yet sent. Can be edited freely.
- SCHEDULED: Set to send at a future date/time.
- RUNNING: Currently being sent.
- PAUSED: Manually paused during sending.
- COMPLETED: All messages sent.
- CANCELLED: Manually cancelled.

A campaign can only be deleted when in DRAFT or CANCELLED status.
You cannot edit a campaign that is RUNNING or COMPLETED.
