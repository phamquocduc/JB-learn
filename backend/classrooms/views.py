from __future__ import annotations

from django.db import transaction
from django.db.models import Count, Max, Q
from django.shortcuts import get_object_or_404
from django.utils.translation import gettext as _
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from cards.models import Card, CardReview, Course
from cards.serializers import CourseSerializer
from shadowing.models import ShadowingVideo, UserShadowingProgress
from shadowing.serializers import ShadowingVideoListSerializer

from .models import Classroom, ClassroomMember
from .permissions import can_create_classroom, is_classroom_manager
from .serializers import (
    ClassroomJoinSerializer,
    ClassroomMemberSerializer,
    ClassroomMemberUpdateSerializer,
    ClassroomSerializer,
)


class ClassroomViewSet(viewsets.ModelViewSet):
    """CRUD + Invite anti-share + Member approval + Content attach + Progress analytics."""

    serializer_class = ClassroomSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Classroom.objects.select_related("teacher").annotate(
            active_members_count=Count(
                "members",
                filter=Q(members__status=ClassroomMember.MemberStatus.ACTIVE),
                distinct=True,
            ),
            pending_members_count=Count(
                "members",
                filter=Q(members__status=ClassroomMember.MemberStatus.PENDING),
                distinct=True,
            ),
            courses_count=Count("courses", distinct=True),
            videos_count=Count("shadowing_videos", distinct=True),
        )
        if user.is_superuser or user.get_effective_role_slug() == "admin":
            return qs
        return qs.filter(
            Q(teacher=user)
            | Q(
                members__user=user,
                members__status__in=(
                    ClassroomMember.MemberStatus.ACTIVE,
                    ClassroomMember.MemberStatus.PENDING,
                ),
            )
        ).distinct()

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        user = getattr(self.request, "user", None)
        if user and user.is_authenticated:
            ctx["my_memberships_map"] = {
                m.classroom_id: m
                for m in ClassroomMember.objects.filter(user=user)
            }
        return ctx

    def perform_create(self, serializer):
        user = self.request.user
        if not can_create_classroom(user):
            raise PermissionDenied(
                _("Vai trò của bạn chưa được cấp quyền tạo lớp học.")
            )
        with transaction.atomic():
            classroom = serializer.save(teacher=user)
            ClassroomMember.objects.get_or_create(
                classroom=classroom,
                user=user,
                defaults={
                    "role": ClassroomMember.MemberRole.TEACHER,
                    "status": ClassroomMember.MemberStatus.ACTIVE,
                },
            )

    def _require_manager(self, classroom: Classroom) -> None:
        if not is_classroom_manager(self.request.user, classroom):
            raise PermissionDenied(
                _("Chỉ giáo viên hoặc trợ giảng của lớp mới có quyền thực hiện thao tác này.")
            )

    def perform_update(self, serializer):
        self._require_manager(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance: Classroom):
        self._require_manager(instance)
        instance.delete()

    @action(detail=True, methods=["post"], url_path="regenerate-code")
    def regenerate_code(self, request, pk=None):
        classroom = self.get_object()
        self._require_manager(classroom)
        with transaction.atomic():
            locked = Classroom.objects.select_for_update().get(pk=classroom.pk)
            new_code = locked.rotate_invite_code()
        return Response(
            {
                "invite_code": new_code,
                "invite_uses_count": 0,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["post"], url_path="join")
    def join(self, request):
        """
        Atomic invite-code join with anti-share guardrails:
        - `is_active` and `invite_enabled` check
        - `invite_expires_at` expiry check
        - `invite_max_uses` cap enforced under `select_for_update()`
        - `require_approval=True` places new users in `pending` until teacher approves
        """
        serializer = ClassroomJoinSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data["invite_code"]
        user = request.user

        with transaction.atomic():
            classroom = (
                Classroom.objects.select_for_update()
                .filter(invite_code=code)
                .first()
            )
            if not classroom or not classroom.is_active:
                return Response(
                    {"detail": _("Mã mời lớp học không tồn tại hoặc lớp đã đóng.")},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if not classroom.invite_enabled:
                return Response(
                    {"detail": _("Mã mời hiện đang bị khoá bởi giáo viên.")},
                    status=status.HTTP_403_FORBIDDEN,
                )

            existing = ClassroomMember.objects.filter(
                classroom=classroom, user=user
            ).first()
            if existing is not None:
                if existing.status == ClassroomMember.MemberStatus.ACTIVE:
                    return Response(
                        {
                            "detail": _("Bạn đã là thành viên của lớp học này."),
                            "classroom": ClassroomSerializer(
                                classroom, context=self.get_serializer_context()
                            ).data,
                            "membership": ClassroomMemberSerializer(existing).data,
                        },
                        status=status.HTTP_200_OK,
                    )
                if existing.status == ClassroomMember.MemberStatus.PENDING:
                    return Response(
                        {
                            "detail": _("Yêu cầu tham gia lớp của bạn đang chờ giáo viên duyệt."),
                            "classroom": ClassroomSerializer(
                                classroom, context=self.get_serializer_context()
                            ).data,
                            "membership": ClassroomMemberSerializer(existing).data,
                        },
                        status=status.HTTP_200_OK,
                    )
                # Previously removed student cannot rejoin silently via shared link
                return Response(
                    {"detail": _("Tài khoản của bạn đã bị xoá khỏi lớp học này.")},
                    status=status.HTTP_403_FORBIDDEN,
                )

            if classroom.is_invite_expired:
                return Response(
                    {"detail": _("Mã mời lớp học đã hết hạn. Vui lòng liên hệ giáo viên.")},
                    status=status.HTTP_403_FORBIDDEN,
                )

            if classroom.is_invite_exhausted:
                return Response(
                    {"detail": _("Mã mời lớp học đã đạt số lượt tham gia tối đa.")},
                    status=status.HTTP_403_FORBIDDEN,
                )

            next_status = (
                ClassroomMember.MemberStatus.PENDING
                if classroom.require_approval
                else ClassroomMember.MemberStatus.ACTIVE
            )
            membership = ClassroomMember.objects.create(
                classroom=classroom,
                user=user,
                role=ClassroomMember.MemberRole.STUDENT,
                status=next_status,
            )
            classroom.invite_uses_count += 1
            classroom.save(update_fields=["invite_uses_count", "updated_at"])

        detail_msg = (
            _("Đã gửi yêu cầu tham gia lớp. Vui lòng chờ giáo viên duyệt.")
            if next_status == ClassroomMember.MemberStatus.PENDING
            else _("Tham gia lớp học thành công.")
        )
        return Response(
            {
                "detail": detail_msg,
                "classroom": ClassroomSerializer(
                    classroom, context=self.get_serializer_context()
                ).data,
                "membership": ClassroomMemberSerializer(membership).data,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["get"], url_path="members")
    def members(self, request, pk=None):
        classroom = self.get_object()
        self._require_manager(classroom)
        status_filter = (request.query_params.get("status") or "").strip().lower()
        qs = classroom.members.select_related("user").order_by("status", "-joined_at")
        if status_filter in ClassroomMember.MemberStatus.values:
            qs = qs.filter(status=status_filter)
        return Response(
            ClassroomMemberSerializer(qs, many=True).data,
            status=status.HTTP_200_OK,
        )

    @action(
        detail=True,
        methods=["patch", "delete"],
        url_path=r"members/(?P<member_id>\d+)",
    )
    def manage_member(self, request, pk=None, member_id=None):
        classroom = self.get_object()
        self._require_manager(classroom)
        member = get_object_or_404(
            ClassroomMember.objects.select_related("user"),
            pk=member_id,
            classroom=classroom,
        )
        if member.user_id == classroom.teacher_id:
            return Response(
                {"detail": _("Không thể xoá hoặc thay đổi vai trò giáo viên phụ trách chính.")},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.method == "DELETE":
            member.status = ClassroomMember.MemberStatus.REMOVED
            member.save(update_fields=["status", "updated_at"])
            return Response(status=status.HTTP_204_NO_CONTENT)

        serializer = ClassroomMemberUpdateSerializer(
            member, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            ClassroomMemberSerializer(member).data,
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["get", "post", "delete"], url_path="content")
    def content(self, request, pk=None):
        classroom = self.get_object()
        user = request.user
        is_mgr = is_classroom_manager(user, classroom)

        if request.method == "GET":
            is_active_member = ClassroomMember.objects.filter(
                classroom=classroom,
                user=user,
                status=ClassroomMember.MemberStatus.ACTIVE,
            ).exists()
            if not is_mgr and not is_active_member:
                raise PermissionDenied(
                    _("Yêu cầu tham gia lớp của bạn chưa được duyệt để xem học liệu.")
                )
            courses = classroom.courses.annotate(
                card_count=Count("cards")
            ).select_related("created_by")
            videos = classroom.shadowing_videos.select_related("created_by")
            return Response(
                {
                    "courses": CourseSerializer(
                        courses, many=True, context={"request": request}
                    ).data,
                    "videos": ShadowingVideoListSerializer(
                        videos, many=True, context={"request": request}
                    ).data,
                },
                status=status.HTTP_200_OK,
            )

        self._require_manager(classroom)
        course_id = request.data.get("course_id")
        video_id = request.data.get("video_id")

        if course_id is not None:
            course = get_object_or_404(
                Course.objects.visible_to(user), pk=course_id
            )
            if request.method == "POST":
                classroom.courses.add(course)
            else:
                classroom.courses.remove(course)
            return Response(
                {"detail": _("Đã cập nhật bộ thẻ trong lớp học.")},
                status=status.HTTP_200_OK,
            )

        if video_id is not None:
            video = get_object_or_404(
                ShadowingVideo.objects.visible_to(user), pk=video_id
            )
            if request.method == "POST":
                classroom.shadowing_videos.add(video)
            else:
                classroom.shadowing_videos.remove(video)
            return Response(
                {"detail": _("Đã cập nhật video Shadowing trong lớp học.")},
                status=status.HTTP_200_OK,
            )

        return Response(
            {"detail": _("Vui lòng cung cấp course_id hoặc video_id.")},
            status=status.HTTP_400_BAD_REQUEST,
        )

    @action(detail=True, methods=["get"], url_path="progress")
    def progress(self, request, pk=None):
        """Aggregated learner progress from existing CardReview & UserShadowingProgress (no N+1)."""
        classroom = self.get_object()
        self._require_manager(classroom)

        students = list(
            classroom.members.select_related("user")
            .filter(
                role=ClassroomMember.MemberRole.STUDENT,
                status=ClassroomMember.MemberStatus.ACTIVE,
            )
            .order_by("user__username")
        )
        student_ids = [s.user_id for s in students]
        course_ids = list(classroom.courses.values_list("id", flat=True))
        video_ids = list(classroom.shadowing_videos.values_list("id", flat=True))
        total_cards = (
            Card.objects.filter(course_id__in=course_ids).count()
            if course_ids
            else 0
        )
        total_videos = len(video_ids)

        card_stats_map: dict[int, dict] = {}
        if student_ids and course_ids:
            for row in (
                CardReview.objects.filter(
                    user_id__in=student_ids,
                    card__course_id__in=course_ids,
                )
                .values("user_id")
                .annotate(
                    reviewed_cards=Count("id"),
                    mastered_cards=Count(
                        "id",
                        filter=Q(status=CardReview.StudyStatus.MASTERED),
                    ),
                    last_card_activity=Max("last_reviewed_at"),
                )
            ):
                card_stats_map[row["user_id"]] = row

        shadow_stats_map: dict[int, dict] = {}
        if student_ids and video_ids:
            for row in (
                UserShadowingProgress.objects.filter(
                    user_id__in=student_ids,
                    video_id__in=video_ids,
                )
                .values("user_id")
                .annotate(
                    videos_started=Count("id"),
                    last_shadow_activity=Max("last_studied_at"),
                )
            ):
                shadow_stats_map[row["user_id"]] = row

        rows = []
        for member in students:
            c_stat = card_stats_map.get(member.user_id, {})
            s_stat = shadow_stats_map.get(member.user_id, {})
            reviewed = int(c_stat.get("reviewed_cards") or 0)
            mastered = int(c_stat.get("mastered_cards") or 0)
            videos_started = int(s_stat.get("videos_started") or 0)
            completion_pct = (
                round((reviewed / total_cards) * 100) if total_cards > 0 else 0
            )
            last_card = c_stat.get("last_card_activity")
            last_shadow = s_stat.get("last_shadow_activity")
            last_active = max(
                (dt for dt in (last_card, last_shadow) if dt is not None),
                default=None,
            )
            rows.append(
                {
                    "member_id": member.id,
                    "user_id": member.user_id,
                    "username": member.user.username,
                    "email": member.user.email,
                    "reviewed_cards": reviewed,
                    "mastered_cards": mastered,
                    "total_cards": total_cards,
                    "completion_pct": completion_pct,
                    "videos_started": videos_started,
                    "total_videos": total_videos,
                    "last_active_at": last_active.isoformat() if last_active else None,
                }
            )

        return Response(
            {
                "summary": {
                    "students_count": len(rows),
                    "total_cards": total_cards,
                    "total_videos": total_videos,
                },
                "results": rows,
            },
            status=status.HTTP_200_OK,
        )
