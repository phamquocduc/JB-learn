from __future__ import annotations

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from .models import Classroom, ClassroomMember
from .permissions import is_classroom_manager


class ClassroomMemberSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = ClassroomMember
        fields = [
            "id",
            "classroom",
            "user",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "role_display",
            "status",
            "status_display",
            "joined_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "classroom",
            "user",
            "username",
            "email",
            "first_name",
            "last_name",
            "role_display",
            "status_display",
            "joined_at",
            "updated_at",
        ]


class ClassroomMemberUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClassroomMember
        fields = ["role", "status"]

    def validate_role(self, value: str) -> str:
        if value not in ClassroomMember.MemberRole.values:
            raise serializers.ValidationError(_("Vai trò thành viên không hợp lệ."))
        return value

    def validate_status(self, value: str) -> str:
        if value not in ClassroomMember.MemberStatus.values:
            raise serializers.ValidationError(_("Trạng thái thành viên không hợp lệ."))
        return value


class ClassroomSerializer(serializers.ModelSerializer):
    teacher_username = serializers.CharField(source="teacher.username", read_only=True)
    invite_enabled = serializers.BooleanField(required=False, default=True)
    require_approval = serializers.BooleanField(required=False, default=True)
    is_active = serializers.BooleanField(required=False, default=True)
    active_members_count = serializers.SerializerMethodField()
    pending_members_count = serializers.SerializerMethodField()
    courses_count = serializers.SerializerMethodField()
    videos_count = serializers.SerializerMethodField()
    is_manager = serializers.SerializerMethodField()
    my_status = serializers.SerializerMethodField()
    my_role = serializers.SerializerMethodField()
    is_invite_expired = serializers.BooleanField(read_only=True)
    is_invite_exhausted = serializers.BooleanField(read_only=True)

    class Meta:
        model = Classroom
        fields = [
            "id",
            "name",
            "description",
            "level",
            "teacher",
            "teacher_username",
            "invite_code",
            "invite_enabled",
            "require_approval",
            "invite_expires_at",
            "invite_max_uses",
            "invite_uses_count",
            "is_invite_expired",
            "is_invite_exhausted",
            "is_active",
            "active_members_count",
            "pending_members_count",
            "courses_count",
            "videos_count",
            "is_manager",
            "my_status",
            "my_role",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "teacher",
            "teacher_username",
            "invite_code",
            "invite_uses_count",
            "is_invite_expired",
            "is_invite_exhausted",
            "active_members_count",
            "pending_members_count",
            "courses_count",
            "videos_count",
            "is_manager",
            "my_status",
            "my_role",
            "created_at",
            "updated_at",
        ]

    def to_internal_value(self, data):
        ret = super().to_internal_value(data)
        # Prevent DRF multipart/form-data HTML checkbox semantics from flipping omitted flags to False
        for flag in ("invite_enabled", "require_approval", "is_active"):
            if flag not in data:
                if self.instance is None:
                    ret[flag] = True
                else:
                    ret.pop(flag, None)
        return ret

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError(_("Tên lớp học không được để trống."))
        return cleaned

    def validate_invite_max_uses(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError(_("Số lượt sử dụng tối đa phải lớn hơn 0."))
        return value

    def to_representation(self, instance: Classroom) -> dict:
        data = super().to_representation(instance)
        # Hide invite secrets/counters from students who are not managers
        if not data.get("is_manager"):
            data.pop("invite_code", None)
            data.pop("invite_uses_count", None)
            data.pop("invite_max_uses", None)
            data.pop("invite_expires_at", None)
            data.pop("pending_members_count", None)
        return data

    def get_active_members_count(self, obj: Classroom) -> int:
        if hasattr(obj, "active_members_count"):
            return int(obj.active_members_count)
        return obj.members.filter(status=ClassroomMember.MemberStatus.ACTIVE).count()

    def get_pending_members_count(self, obj: Classroom) -> int:
        if hasattr(obj, "pending_members_count"):
            return int(obj.pending_members_count)
        return obj.members.filter(status=ClassroomMember.MemberStatus.PENDING).count()

    def get_courses_count(self, obj: Classroom) -> int:
        if hasattr(obj, "courses_count"):
            return int(obj.courses_count)
        return obj.courses.count()

    def get_videos_count(self, obj: Classroom) -> int:
        if hasattr(obj, "videos_count"):
            return int(obj.videos_count)
        return obj.shadowing_videos.count()

    def get_is_manager(self, obj: Classroom) -> bool:
        request = self.context.get("request")
        user = getattr(request, "user", None)
        return is_classroom_manager(user, obj)

    def _my_membership(self, obj: Classroom):
        mem_map = self.context.get("my_memberships_map")
        if isinstance(mem_map, dict):
            return mem_map.get(obj.id)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return None
        return obj.members.filter(user=user).first()

    def get_my_status(self, obj: Classroom) -> str | None:
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and user.is_authenticated and obj.teacher_id == user.id:
            return ClassroomMember.MemberStatus.ACTIVE
        membership = self._my_membership(obj)
        return membership.status if membership else None

    def get_my_role(self, obj: Classroom) -> str | None:
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and user.is_authenticated and obj.teacher_id == user.id:
            return ClassroomMember.MemberRole.TEACHER
        membership = self._my_membership(obj)
        return membership.role if membership else None


class ClassroomJoinSerializer(serializers.Serializer):
    invite_code = serializers.CharField(required=True, max_length=32)

    def validate_invite_code(self, value: str) -> str:
        cleaned = value.strip().upper()
        if not cleaned:
            raise serializers.ValidationError(_("Vui lòng nhập mã mời lớp học."))
        return cleaned
