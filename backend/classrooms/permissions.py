from __future__ import annotations

from rest_framework.permissions import BasePermission

from .models import Classroom, ClassroomMember


def is_classroom_manager(user, classroom: Classroom) -> bool:
    """True for system admin, classroom owner teacher, or active teacher/TA member."""
    if not user or not getattr(user, "is_authenticated", False):
        return False
    if user.is_superuser or user.get_effective_role_slug() == "admin":
        return True
    if classroom.teacher_id == user.id:
        return True
    return ClassroomMember.objects.filter(
        classroom=classroom,
        user=user,
        role__in=(
            ClassroomMember.MemberRole.TEACHER,
            ClassroomMember.MemberRole.TA,
        ),
        status=ClassroomMember.MemberStatus.ACTIVE,
    ).exists()


def can_create_classroom(user) -> bool:
    if not user or not getattr(user, "is_authenticated", False) or not user.is_active:
        return False
    if user.is_superuser or user.get_effective_role_slug() in ("admin", "moderator"):
        return True
    return bool(hasattr(user, "has_perm_code") and user.has_perm_code("classrooms.create"))


class CanManageClassroom(BasePermission):
    """Only classroom owner/active teacher/TA or system admin can manage classroom settings/members."""

    def has_object_permission(self, request, view, obj: Classroom) -> bool:
        return is_classroom_manager(request.user, obj)
