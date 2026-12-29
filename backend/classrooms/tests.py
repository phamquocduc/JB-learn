from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from cards.models import Card, CardReview, Course
from shadowing.models import ShadowingVideo, UserShadowingProgress
from users.rbac import ensure_default_rbac_and_modules, get_default_role_record

from .models import Classroom, ClassroomMember

User = get_user_model()


class ClassroomAPITestCase(APITestCase):
    def setUp(self):
        ensure_default_rbac_and_modules()
        self.mod_role = get_default_role_record("moderator")
        self.learner_role = get_default_role_record("learner")

        self.teacher = User.objects.create_user(
            username="teacher1",
            email="teacher1@example.com",
            password="StrongPassword123!",
            role=self.mod_role,
        )
        self.student1 = User.objects.create_user(
            username="student1",
            email="student1@example.com",
            password="StrongPassword123!",
            role=self.learner_role,
        )
        self.student2 = User.objects.create_user(
            username="student2",
            email="student2@example.com",
            password="StrongPassword123!",
            role=self.learner_role,
        )
        self.outsider = User.objects.create_user(
            username="outsider",
            email="outsider@example.com",
            password="StrongPassword123!",
            role=self.learner_role,
        )

        self.teacher_token = Token.objects.create(user=self.teacher).key
        self.student1_token = Token.objects.create(user=self.student1).key
        self.student2_token = Token.objects.create(user=self.student2).key
        self.outsider_token = Token.objects.create(user=self.outsider).key

    def _auth(self, token: str):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")

    def test_only_moderator_or_admin_can_create_classroom(self):
        self._auth(self.student1_token)
        res_denied = self.client.post(
            "/api/classrooms/", {"name": "Unauthorized Class", "level": "N3"}
        )
        self.assertEqual(res_denied.status_code, status.HTTP_403_FORBIDDEN)

        self._auth(self.teacher_token)
        res_ok = self.client.post(
            "/api/classrooms/",
            {"name": "N3 Evening Class", "level": "N3", "invite_max_uses": 2},
        )
        self.assertEqual(res_ok.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res_ok.data["require_approval"])
        self.assertEqual(len(res_ok.data["invite_code"]), 8)

    def test_anti_share_approval_and_visibility_isolation(self):
        self._auth(self.teacher_token)
        cls_res = self.client.post(
            "/api/classrooms/",
            {"name": "N3 Cohort A", "level": "N3", "require_approval": True},
        )
        cls_id = cls_res.data["id"]
        invite_code = cls_res.data["invite_code"]

        # Create private course + card + private video and attach to classroom
        private_course = Course.objects.create(
            title="Private Cohort Course",
            level="N3",
            card_type="grammar",
            is_public=False,
            created_by=self.teacher,
        )
        card = Card.objects.create(
            course=private_course,
            card_type="grammar",
            level="N3",
            front_text="~うちに",
            meaning="trong lúc",
            is_public=False,
            created_by=self.teacher,
        )
        private_video = ShadowingVideo.objects.create(
            title="Private Cohort Video",
            level="N3",
            topic="life",
            is_public=False,
            created_by=self.teacher,
        )
        self.client.post(
            f"/api/classrooms/{cls_id}/content/", {"course_id": private_course.id}
        )
        self.client.post(
            f"/api/classrooms/{cls_id}/content/", {"video_id": private_video.id}
        )

        # Student1 joins -> PENDING (cannot see invite_code or content yet!)
        self._auth(self.student1_token)
        join_res = self.client.post(
            "/api/classrooms/join/", {"invite_code": invite_code}
        )
        self.assertEqual(join_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(join_res.data["membership"]["status"], "pending")
        self.assertNotIn("invite_code", join_res.data["classroom"])

        content_pending = self.client.get(f"/api/classrooms/{cls_id}/content/")
        self.assertEqual(content_pending.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(
            Course.objects.visible_to(self.student1).filter(id=private_course.id).exists()
        )
        self.assertFalse(
            ShadowingVideo.objects.visible_to(self.student1).filter(id=private_video.id).exists()
        )

        # Teacher approves student1 -> ACTIVE (now sees private content!)
        member_id = join_res.data["membership"]["id"]
        self._auth(self.teacher_token)
        approve_res = self.client.patch(
            f"/api/classrooms/{cls_id}/members/{member_id}/",
            {"status": "active"},
            format="json",
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)

        self._auth(self.student1_token)
        content_active = self.client.get(f"/api/classrooms/{cls_id}/content/")
        self.assertEqual(content_active.status_code, status.HTTP_200_OK)
        self.assertEqual(len(content_active.data["courses"]), 1)
        self.assertEqual(len(content_active.data["videos"]), 1)
        self.assertTrue(
            Card.objects.visible_to(self.student1).filter(id=card.id).exists()
        )

        # Outsider & Guest still CANNOT see private course or video
        self.assertFalse(
            Course.objects.visible_to(self.outsider).filter(id=private_course.id).exists()
        )
        self.assertFalse(
            Course.objects.visible_to(None).filter(id=private_course.id).exists()
        )

        # Record progress & verify teacher analytics
        CardReview.objects.create(
            user=self.student1,
            card=card,
            state=CardReview.ReviewState.REVIEW,
            status=CardReview.StudyStatus.MASTERED,
            last_reviewed_at=timezone.now(),
        )
        UserShadowingProgress.objects.create(
            user=self.student1, video=private_video, current_segment_index=2
        )
        self._auth(self.teacher_token)
        prog_res = self.client.get(f"/api/classrooms/{cls_id}/progress/")
        self.assertEqual(prog_res.status_code, status.HTTP_200_OK)
        self.assertEqual(prog_res.data["summary"]["students_count"], 1)
        self.assertEqual(prog_res.data["results"][0]["reviewed_cards"], 1)
        self.assertEqual(prog_res.data["results"][0]["mastered_cards"], 1)
        self.assertEqual(prog_res.data["results"][0]["completion_pct"], 100)
        self.assertEqual(prog_res.data["results"][0]["videos_started"], 1)

    def test_invite_max_uses_expiry_disabled_and_rotation(self):
        classroom = Classroom.objects.create(
            name="Limited Class",
            level="N3",
            teacher=self.teacher,
            require_approval=False,
            invite_max_uses=1,
        )
        # First join succeeds
        self._auth(self.student1_token)
        res1 = self.client.post(
            "/api/classrooms/join/", {"invite_code": classroom.invite_code}
        )
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)

        # Second join blocked by invite_max_uses=1
        self._auth(self.student2_token)
        res2 = self.client.post(
            "/api/classrooms/join/", {"invite_code": classroom.invite_code}
        )
        self.assertEqual(res2.status_code, status.HTTP_403_FORBIDDEN)

        # Rotate code -> old code invalid, new code works and resets counter
        old_code = classroom.invite_code
        self._auth(self.teacher_token)
        rot_res = self.client.post(f"/api/classrooms/{classroom.id}/regenerate-code/")
        self.assertEqual(rot_res.status_code, status.HTTP_200_OK)
        new_code = rot_res.data["invite_code"]
        self.assertNotEqual(old_code, new_code)

        self._auth(self.student2_token)
        self.assertEqual(
            self.client.post("/api/classrooms/join/", {"invite_code": old_code}).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.post("/api/classrooms/join/", {"invite_code": new_code}).status_code,
            status.HTTP_201_CREATED,
        )

        # Expired invite blocked
        classroom.invite_expires_at = timezone.now() - timedelta(minutes=5)
        classroom.invite_max_uses = 10
        classroom.save(update_fields=["invite_expires_at", "invite_max_uses"])
        self._auth(self.outsider_token)
        self.assertEqual(
            self.client.post("/api/classrooms/join/", {"invite_code": new_code}).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Disabled invite blocked
        classroom.invite_expires_at = None
        classroom.invite_enabled = False
        classroom.save(update_fields=["invite_expires_at", "invite_enabled"])
        self.assertEqual(
            self.client.post("/api/classrooms/join/", {"invite_code": new_code}).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_removed_student_cannot_rejoin_with_same_link(self):
        classroom = Classroom.objects.create(
            name="Protected Class",
            level="N3",
            teacher=self.teacher,
            require_approval=False,
        )
        member = ClassroomMember.objects.create(
            classroom=classroom,
            user=self.student1,
            role=ClassroomMember.MemberRole.STUDENT,
            status=ClassroomMember.MemberStatus.ACTIVE,
        )
        self._auth(self.teacher_token)
        del_res = self.client.delete(
            f"/api/classrooms/{classroom.id}/members/{member.id}/"
        )
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)

        self._auth(self.student1_token)
        rejoin_res = self.client.post(
            "/api/classrooms/join/", {"invite_code": classroom.invite_code}
        )
        self.assertEqual(rejoin_res.status_code, status.HTTP_403_FORBIDDEN)
