PROJECTHUB - UPDATED TASKS APP

Changes:
- Added shared permission for ADMIN, PROJECT_MANAGER and PROJECT_LEAD.
- Project Managers see/manage tasks only in projects assigned through project_manager.
- Project Leads see/manage tasks only in projects assigned through project_lead.
- Admin retains full task access.
- Task create/update validates that the selected project belongs to the logged-in Project Manager or Project Lead.
- Task comments and attachments use the same project-scoped permission checks.
- Existing task models, serializers, URLs, activity logging, reminder command and email notification flow are retained.

Installation:
1. Back up your existing backend/tasks folder.
2. Extract this ZIP.
3. Replace backend/tasks with the included tasks folder.
4. From the backend directory run:
   python manage.py check
5. If check passes, run:
   python manage.py runserver

No model fields were changed, so this update does not introduce a new tasks migration.

Note:
The backend must already contain the Project.project_lead field and its migration, and the ProjectLead role must exist in the User model.
