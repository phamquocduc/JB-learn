from __future__ import annotations

import secrets
import string

from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

INVITE_CODE_ALPHABET = string.ascii_uppercase + string.digits
# Exclude ambiguous characters for easy verbal/chat sharing
INVITE_CODE_ALPHABET = (
    INVITE_CODE_ALPHABET.replace("O", "")
    .replace("0", "")
    .replace("I", "")
    .replace("1", "")
)


def generate_invite_code(length: int = 8) -> str:
    return "".join(secrets.choice(INVITE_CODE_ALPHABET) for _ in range(length))


def get_active_classroom_ids(user) -> list[int]:
    if not user or not getattr(user, "is_authenticated", False):
        return []
    return list(
        ClassroomMember.objects.filter(
            user=user,
            status=ClassroomMember.MemberStatus.ACTIVE,
            classroom__is_active=True,
        ).values_list("classroom_id", flat=True)
    )


class Classroom(models.Model):
    """Classroom owned by a teacher/moderator for B2B/B2B2C cohort learning."""

    class JLPTLevel(models.TextChoices):
        N5 = "N5", "JLPT N5"
        N4 = "N4", "JLPT N4"
        N3 = "N3", "JLPT N3"
        N2 = "N2", "JLPT N2"
        N1 = "N1", "JLPT N1"

    name = models.CharField(
        max_length=150,
        verbose_name="Tên lớp học",
    )
    description = models.TextField(
        blank=True,
        default="",
        verbose_name="Mô tả lớp học",
    )
    level = models.CharField(
        max_length=5,
        choices=JLPTLevel.choices,
        default=JLPTLevel.N3,
        db_index=True,
        verbose_name="Cấp độ JLPT",
    )
    teacher = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="taught_classrooms",
        verbose_name="Giáo viên phụ trách",
    )
    invite_code = models.CharField(
        max_length=16,
        unique=True,
        db_index=True,
        verbose_name="Mã mời tham gia",
    )
    invite_enabled = models.BooleanField(
        default=True,
        verbose_name="Cho phép tham gia bằng mã mời",
    )
    require_approval = models.BooleanField(
        default=True,
        verbose_name="Cần giáo viên duyệt trước khi vào lớp",
    )
    invite_expires_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Thời điểm hết hạn mã mời",
    )
    invite_max_uses = models.PositiveIntegerField(
        null=True,
        blank=True,
        verbose_name="Số lượt sử dụng tối đa",
    )
    invite_uses_count = models.PositiveIntegerField(
        default=0,
        verbose_name="Số lượt đã sử dụng",
    )
    is_active = models.BooleanField(
        default=True,
        db_index=True,
        verbose_name="Đang hoạt động",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Lớp học"
        verbose_name_plural = "Danh sách lớp học"
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(
                fields=["teacher", "is_active"],
                name="classroom_teacher_active_idx",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.invite_code:
            candidate = generate_invite_code()
            while Classroom.objects.filter(invite_code=candidate).exists():
                candidate = generate_invite_code()
            self.invite_code = candidate
        else:
            self.invite_code = self.invite_code.strip().upper()
        super().save(*args, **kwargs)

    @property
    def is_invite_expired(self) -> bool:
        return bool(
            self.invite_expires_at is not None
            and timezone.now() >= self.invite_expires_at
        )

    @property
    def is_invite_exhausted(self) -> bool:
        return bool(
            self.invite_max_uses is not None
            and self.invite_uses_count >= self.invite_max_uses
        )

    def rotate_invite_code(self) -> str:
        candidate = generate_invite_code()
        while Classroom.objects.filter(invite_code=candidate).exists():
            candidate = generate_invite_code()
        self.invite_code = candidate
        self.invite_uses_count = 0
        self.save(update_fields=["invite_code", "invite_uses_count", "updated_at"])
        return self.invite_code

    def __str__(self) -> str:
        return f"[{self.level}] {self.name}"


class ClassroomMember(models.Model):
    """Membership linking a user to a classroom with role and approval status."""

    class MemberRole(models.TextChoices):
        TEACHER = "teacher", _("Giáo viên")
        TA = "ta", _("Trợ giảng")
        STUDENT = "student", _("Học viên")

    class MemberStatus(models.TextChoices):
        PENDING = "pending", _("Chờ duyệt")
        ACTIVE = "active", _("Đang học")
        REMOVED = "removed", _("Đã xoá khỏi lớp")

    classroom = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        related_name="members",
        verbose_name="Lớp học",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="classroom_memberships",
        verbose_name="Thành viên",
    )
    role = models.CharField(
        max_length=16,
        choices=MemberRole.choices,
        default=MemberRole.STUDENT,
        verbose_name="Vai trò trong lớp",
    )
    status = models.CharField(
        max_length=16,
        choices=MemberStatus.choices,
        default=MemberStatus.PENDING,
        db_index=True,
        verbose_name="Trạng thái",
    )
    joined_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Thành viên lớp học"
        verbose_name_plural = "Danh sách thành viên lớp học"
        ordering = ["-joined_at", "-id"]
        constraints = [
            models.UniqueConstraint(
                fields=["classroom", "user"],
                name="unique_classroom_member",
            )
        ]
        indexes = [
            models.Index(
                fields=["user", "status"],
                name="classroom_member_user_stat_idx",
            ),
            models.Index(
                fields=["classroom", "status"],
                name="classroom_member_cls_stat_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user} @ {self.classroom} ({self.role}/{self.status})"
