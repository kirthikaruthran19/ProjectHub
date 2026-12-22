from rest_framework.permissions import BasePermission

from .models import ConversationMember


class IsChatParticipant(BasePermission):
    """
    Allows access only to authenticated users
    who are active members of the conversation.
    """

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False

        conversation = getattr(obj, "conversation", obj)

        return ConversationMember.objects.filter(
            conversation=conversation,
            user=request.user,
            is_active=True,
        ).exists()


class IsConversationAdmin(BasePermission):
    """
    Allows group administration only to group admins
    or ProjectHub administrators.
    """

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False

        conversation = getattr(obj, "conversation", obj)

        if request.user.is_superuser:
            return True

        membership = ConversationMember.objects.filter(
            conversation=conversation,
            user=request.user,
            is_active=True,
        ).first()

        return bool(
            membership
            and membership.member_role == ConversationMember.MemberRole.ADMIN
        )