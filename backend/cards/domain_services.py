from __future__ import annotations

import re
from typing import Any, Optional

import requests
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import ValidationError

from users.rbac import enforce_module_enabled

from .anki import (
    normalize_srs_state,
    schedule_card_review,
    serialize_srs_state,
)
from .models import Card, CardReview, Course
from .serializers import CardReviewSerializer, UserSerializer

User = get_user_model()


class GoogleTokenVerifierChain:
    """Chain of Responsibility verifying Google OAuth tokens via userinfo or tokeninfo."""

    @staticmethod
    def _verify_access_token(access_token: str) -> Optional[dict[str, Any]]:
        if not access_token:
            return None
        try:
            res = requests.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
                timeout=10,
            )
            if res.status_code == 200:
                return res.json()
        except requests.RequestException:
            return None
        return None

    @staticmethod
    def _verify_id_token(id_token: str) -> Optional[dict[str, Any]]:
        if not id_token:
            return None
        try:
            res = requests.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": id_token},
                timeout=10,
            )
            if res.status_code == 200:
                return res.json()
        except requests.RequestException:
            return None
        return None

    @classmethod
    def verify(
        cls, access_token: str, id_token: str
    ) -> Optional[dict[str, Any]]:
        for verifier, token_val in (
            (cls._verify_access_token, access_token),
            (cls._verify_id_token, id_token),
        ):
            payload = verifier(token_val)
            if payload and isinstance(payload, dict):
                return payload
        return None


class GoogleAuthService:
    """Service Facade encapsulating Google OAuth login & auto-registration."""

    @staticmethod
    def _generate_unique_username(email: str) -> str:
        base_username = email.split("@")[0].lower()
        clean_username = re.sub(r"[^a-zA-Z0-9_]", "", base_username)[:25] or "user"
        username = clean_username
        counter = 1
        while User.objects.filter(username__iexact=username).exists():
            username = f"{clean_username}_{counter}"
            counter += 1
        return username

    @classmethod
    def authenticate(
        cls, *, access_token: str, id_token: str, request_user: Any
    ) -> tuple[dict[str, Any], int]:
        if not access_token and not id_token:
            return (
                {
                    "detail": _(
                        "Vui lòng cung cấp mã xác thực Google (access_token hoặc credential/id_token)."
                    )
                },
                status.HTTP_400_BAD_REQUEST,
            )

        google_user_data = GoogleTokenVerifierChain.verify(access_token, id_token)
        if not google_user_data:
            return (
                {
                    "detail": _(
                        "Xác thực Google không thành công. Mã xác thực không hợp lệ hoặc đã hết hạn."
                    )
                },
                status.HTTP_400_BAD_REQUEST,
            )

        email = (google_user_data.get("email") or "").strip().lower()
        is_verified = str(google_user_data.get("email_verified", "")).lower() in (
            "true",
            "1",
        )
        if not email or not is_verified:
            return (
                {
                    "detail": _(
                        "Tài khoản Google chưa xác thực email hoặc không có email."
                    )
                },
                status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if user:
            if not user.is_active:
                return (
                    {"detail": _("Tài khoản này đã bị vô hiệu hóa.")},
                    status.HTTP_403_FORBIDDEN,
                )
        else:
            enforce_module_enabled(
                "auth.registration",
                request_user,
                custom_message=_("Chức năng đăng ký tài khoản mới hiện đang tạm đóng."),
            )
            first_name = (
                google_user_data.get("given_name")
                or google_user_data.get("name")
                or ""
            )
            last_name = google_user_data.get("family_name") or ""
            user = User.objects.create(
                username=cls._generate_unique_username(email),
                email=email,
                first_name=first_name[:150],
                last_name=last_name[:150],
            )
            user.set_unusable_password()
            user.save()

        token, _created = Token.objects.get_or_create(user=user)
        return (
            {
                "token": token.key,
                "user": UserSerializer(user).data,
            },
            status.HTTP_200_OK,
        )


class CourseCardBulkUpdateService:
    """Propagates bulk course-level edits from a single Card update."""

    CARD_PROPAGATED_FIELDS = ("card_type", "level", "is_public")
    COURSE_SYNC_FIELDS = ("card_type", "level", "is_public")

    @classmethod
    def propagate(
        cls,
        *,
        user: Any,
        updated_card: Card,
        validated_data: dict[str, Any],
        orig_course_id: Optional[int],
        orig_lesson: str,
    ) -> None:
        target_course_id = orig_course_id or updated_card.course_id
        if not target_course_id:
            return

        bulk_fields: dict[str, Any] = {}
        for field in cls.CARD_PROPAGATED_FIELDS:
            if field in validated_data:
                bulk_fields[field] = getattr(updated_card, field)

        if "lesson" in validated_data and validated_data["lesson"] != orig_lesson:
            bulk_fields["lesson"] = updated_card.lesson
        if "course" in validated_data and updated_card.course_id != orig_course_id:
            bulk_fields["course_id"] = updated_card.course_id

        if not bulk_fields:
            return

        qs = Card.objects.filter(course_id=target_course_id)
        if user.is_authenticated and not (
            user.has_perm_code("cards.edit") or user.is_staff
        ):
            qs = qs.filter(created_by=user)
        qs.update(**bulk_fields)

        course_sync = {
            f: bulk_fields[f] for f in cls.COURSE_SYNC_FIELDS if f in bulk_fields
        }
        if course_sync:
            sync_course_id = updated_card.course_id or target_course_id
            Course.objects.filter(id=sync_course_id).update(**course_sync)


class CardReviewService:
    """Facade handling single-card SRS reviews and bulk client-to-server review sync."""

    @staticmethod
    def _build_review_defaults(
        srs: dict[str, Any],
        *,
        now_dt=None,
        min_repetitions: int = 0,
    ) -> dict[str, Any]:
        return {
            "state": srs["state"],
            "status": srs["status"],
            "step_index": srs["step_index"],
            "interval": srs["interval"],
            "learning_minutes": srs["learning_minutes"],
            "ease_factor": srs["ease_factor"],
            "repetitions": max(min_repetitions, srs["repetitions"]),
            "lapses": srs["lapses"],
            "due_at": srs["due_at"] or now_dt,
            "last_reviewed_at": srs["last_reviewed_at"] or now_dt,
            "last_rating": srs["last_rating"],
        }

    @classmethod
    def _upsert_review(
        cls,
        *,
        existing: Optional[CardReview],
        user: Any,
        card_id: int,
        defaults: dict[str, Any],
    ) -> CardReview:
        if existing is not None:
            for field, val in defaults.items():
                setattr(existing, field, val)
            existing.save(update_fields=[*defaults.keys(), "updated_at"])
            return existing
        return CardReview.objects.create(
            user=user,
            card_id=card_id,
            **defaults,
        )

    @classmethod
    def submit_review(
        cls,
        *,
        user: Any,
        card: Card,
        rating_num: int,
        client_state: Optional[dict[str, Any]],
        now_dt=None,
    ) -> dict[str, Any]:
        now_dt = now_dt or timezone.now()

        if user.is_authenticated:
            if rating_num == 0:
                CardReview.objects.filter(user=user, card=card).delete()
                serialized = serialize_srs_state(None, now=now_dt)
                serialized["card"] = card.id
                return serialized

            with transaction.atomic():
                existing = (
                    CardReview.objects.select_for_update()
                    .filter(user=user, card=card)
                    .first()
                )
                base_raw = (
                    existing.to_srs_dict() if existing is not None else client_state
                )
                next_srs = schedule_card_review(base_raw, rating_num, now=now_dt)
                defaults = cls._build_review_defaults(next_srs)
                review_obj = cls._upsert_review(
                    existing=existing,
                    user=user,
                    card_id=card.id,
                    defaults=defaults,
                )
            return CardReviewSerializer(review_obj).data

        # Stateless calculation for Guest user
        next_srs = schedule_card_review(client_state, rating_num, now=now_dt)
        serialized = serialize_srs_state(next_srs, now=now_dt)
        serialized["card"] = card.id
        return serialized

    @classmethod
    def sync_bulk_reviews(
        cls,
        *,
        user: Any,
        raw_reviews: Any,
        now_dt=None,
    ) -> dict[str, Any]:
        if not isinstance(raw_reviews, dict):
            raise ValidationError(
                {"detail": _("Trường 'reviews' phải là một đối tượng (dict).")}
            )

        candidate_ids = []
        for k in raw_reviews.keys():
            try:
                candidate_ids.append(int(k))
            except (ValueError, TypeError):
                continue

        visible_ids = set(
            Card.objects.visible_to(user)
            .filter(id__in=candidate_ids)
            .values_list("id", flat=True)
        )

        now_dt = now_dt or timezone.now()
        synced_count = 0
        srs_states: dict[str, Any] = {}

        with transaction.atomic():
            existing_map = {
                rev.card_id: rev
                for rev in CardReview.objects.select_for_update().filter(
                    user=user, card_id__in=visible_ids
                )
            }
            for cid in visible_ids:
                item = raw_reviews.get(str(cid)) or raw_reviews.get(cid)
                if not item:
                    continue

                if isinstance(item, str):
                    if item.strip().lower() in ("unseen", "reset", "0"):
                        if cid in existing_map:
                            existing_map[cid].delete()
                            synced_count += 1
                        srs_states[str(cid)] = serialize_srs_state(None, now=now_dt)
                        continue
                    try:
                        norm = schedule_card_review(None, item, now=now_dt)
                        norm["last_reviewed_at"] = None
                    except ValueError:
                        continue
                elif isinstance(item, dict):
                    if item.get("reset") is True:
                        if cid in existing_map:
                            existing_map[cid].delete()
                            synced_count += 1
                        srs_states[str(cid)] = serialize_srs_state(None, now=now_dt)
                        continue
                    norm = normalize_srs_state(item)
                else:
                    continue

                if norm["state"] == "new" and norm["status"] == "unseen":
                    continue

                existing = existing_map.get(cid)
                if (
                    existing is not None
                    and existing.last_reviewed_at is not None
                    and (
                        norm["last_reviewed_at"] is None
                        or existing.last_reviewed_at >= norm["last_reviewed_at"]
                    )
                ):
                    srs_states[str(cid)] = serialize_srs_state(
                        existing.to_srs_dict(), now=now_dt
                    )
                    continue

                defaults = cls._build_review_defaults(
                    norm, now_dt=now_dt, min_repetitions=1
                )
                rev_obj = cls._upsert_review(
                    existing=existing,
                    user=user,
                    card_id=cid,
                    defaults=defaults,
                )
                synced_count += 1
                srs_states[str(cid)] = serialize_srs_state(
                    rev_obj.to_srs_dict(), now=now_dt
                )

        return {"synced": synced_count, "srs_states": srs_states}
