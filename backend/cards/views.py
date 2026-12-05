from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.translation import gettext as _
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from core.i18n import SUPPORTED_LANGUAGES, normalize_language_code

from users.permissions import ModuleAccessPermission
from users.rbac import (
    enforce_guest_access,
    enforce_module_enabled,
    enforce_view_permission,
)
from .anki import (
    compute_anki_queue_summary,
    serialize_srs_state,
)
from .domain_services import (
    CardReviewService,
    CourseCardBulkUpdateService,
    GoogleAuthService,
)
from .models import Card, CardReview, Course
from .permissions import IsOwnerOrReadOnly
from .serializers import (
    CardReviewInputSerializer,
    CardSerializer,
    CourseSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        enforce_module_enabled(
            "auth.registration",
            request.user,
            custom_message=_("Chức năng đăng ký tài khoản mới hiện đang tạm đóng."),
        )
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _created = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token = serializer.validated_data["token"]
        return Response(
            {
                "token": token,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


User = get_user_model()


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        access_token = str(request.data.get("access_token") or "").strip()
        id_token = str(
            request.data.get("id_token") or request.data.get("credential") or ""
        ).strip()
        payload, http_status = GoogleAuthService.authenticate(
            access_token=access_token,
            id_token=id_token,
            request_user=request.user,
        )
        return Response(payload, status=http_status)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        if request.auth and hasattr(request.auth, "delete"):
            request.auth.delete()
        elif hasattr(request.user, "auth_token"):
            request.user.auth_token.delete()
        return Response(
            {"detail": _("Đăng xuất thành công.")},
            status=status.HTTP_200_OK,
        )


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def _fresh_user(self, request: Request):
        return (
            type(request.user)
            .objects.select_related("role")
            .filter(pk=request.user.pk)
            .first()
            or request.user
        )

    def get(self, request: Request) -> Response:
        user = self._fresh_user(request)
        return Response(
            UserSerializer(user).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request: Request) -> Response:
        user = self._fresh_user(request)
        if "preferred_language" not in request.data:
            return Response(
                UserSerializer(user).data,
                status=status.HTTP_200_OK,
            )

        raw_lang = request.data.get("preferred_language")
        lang = normalize_language_code(raw_lang)
        if not lang or lang not in SUPPORTED_LANGUAGES:
            return Response(
                {
                    "preferred_language": [
                        _("Ngôn ngữ không hợp lệ. Chỉ hỗ trợ: vi, en.")
                    ]
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if user.preferred_language != lang:
            user.preferred_language = lang
            user.save(update_fields=["preferred_language"])

        return Response(
            UserSerializer(user).data,
            status=status.HTTP_200_OK,
        )


class CourseViewSet(ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [ModuleAccessPermission, IsOwnerOrReadOnly]
    permission_module_prefix = "courses"
    required_module_key = "courses"
    read_permission_codes = (
        "courses.view",
        "courses.view_all",
        "courses.edit",
        "courses.delete",
    )

    def get_queryset(self):
        user = self.request.user
        is_detail = self.action in ("retrieve", "update", "partial_update", "destroy")
        if (
            is_detail
            and user
            and user.is_authenticated
            and any(
                user.has_perm_code(code)
                for code in ("courses.view_all", "courses.edit", "courses.delete")
            )
        ):
            qs = Course.objects.all()
        else:
            qs = Course.objects.visible_to(user)
        qs = qs.select_related("created_by").annotate(card_count=Count("cards"))

        level = self.request.query_params.get("level", "")
        card_type = self.request.query_params.get("card_type", "")
        search = self.request.query_params.get("search", "")
        mine = self.request.query_params.get("mine", "").lower() in ("true", "1", "yes")

        if level:
            qs = qs.by_level(level)
        if card_type:
            qs = qs.by_type(card_type)
        if search:
            qs = qs.search(search)
        if mine:
            if user.is_authenticated:
                qs = qs.filter(created_by=user)
            else:
                qs = qs.none()
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class CardViewSet(ModelViewSet):
    serializer_class = CardSerializer
    permission_classes = [IsOwnerOrReadOnly]
    permission_module_prefix = "cards"

    def initial(self, request: Request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        enforce_guest_access(request)
        enforce_module_enabled("study.cards", request.user)
        has_cards_create_sys = bool(
            request.user.is_authenticated
            and request.user.has_perm_code("cards.create")
        )
        has_cards_admin = bool(
            request.user.is_authenticated
            and any(
                request.user.has_perm_code(code)
                for code in ("cards.view_all", "cards.create", "cards.edit", "cards.delete")
            )
        )
        is_mine = request.query_params.get("mine", "").lower() in ("true", "1", "yes")
        if self.action == "create" and not has_cards_create_sys:
            enforce_module_enabled("study.personal_cards", request.user)
        if is_mine and not has_cards_admin:
            enforce_module_enabled("study.personal_cards", request.user)
        if self.action in ("list", "retrieve", "review", "reviews", "sync_reviews"):
            if is_mine:
                enforce_view_permission(
                    request.user,
                    (
                        "personal_cards.view",
                        "cards.view_all",
                        "cards.edit",
                        "cards.delete",
                    ),
                )
            else:
                enforce_view_permission(
                    request.user,
                    ("cards.view", "cards.view_all", "cards.edit", "cards.delete"),
                )

    def get_base_queryset(self):
        user = self.request.user
        is_detail = self.action in ("retrieve", "update", "partial_update", "destroy", "review")
        if (
            is_detail
            and user
            and user.is_authenticated
            and any(
                user.has_perm_code(code)
                for code in ("cards.view_all", "cards.edit", "cards.delete")
            )
        ):
            qs = Card.objects.all()
        else:
            qs = Card.objects.visible_to(user)
        qs = qs.select_related("course", "created_by")

        card_type = self.request.query_params.get("type", "")
        level = self.request.query_params.get("level", "")
        course = self.request.query_params.get("course", "")
        mine = self.request.query_params.get("mine", "").lower() in ("true", "1", "yes")

        if card_type:
            qs = qs.by_type(card_type)
        if level:
            qs = qs.by_level(level)
        if course:
            qs = qs.by_course(course)
        if mine:
            if user.is_authenticated:
                qs = qs.filter(created_by=user)
            else:
                qs = qs.none()
        return qs

    def get_queryset(self):
        qs = self.get_base_queryset()
        lesson = self.request.query_params.get("lesson", "")
        search = self.request.query_params.get("search", "")
        due = self.request.query_params.get("due", "").lower() in ("true", "1", "yes")
        srs_state = self.request.query_params.get("srs_state", "").strip().lower()
        status_param = self.request.query_params.get("status", "").strip().lower()

        if lesson:
            qs = qs.by_lesson(lesson)
        if search:
            qs = qs.search(search)
        if due or status_param == "due":
            if self.request.user.is_authenticated:
                qs = qs.filter(
                    Q(reviews__due_at__lte=timezone.now())
                    | Q(reviews__due_at__isnull=True),
                    reviews__user=self.request.user,
                    reviews__state__in=[
                        CardReview.ReviewState.LEARNING,
                        CardReview.ReviewState.REVIEW,
                        CardReview.ReviewState.RELEARNING,
                    ],
                )
            else:
                qs = qs.none()
        if status_param == "again":
            srs_state = "relearning"
        if status_param in ("unseen", "learned", "remembered", "mastered"):
            if self.request.user.is_authenticated:
                if status_param == "unseen":
                    qs = qs.exclude(
                        reviews__user=self.request.user,
                        reviews__status__in=[
                            CardReview.StudyStatus.LEARNED,
                            CardReview.StudyStatus.REMEMBERED,
                            CardReview.StudyStatus.MASTERED,
                        ],
                    )
                else:
                    qs = qs.filter(
                        reviews__user=self.request.user,
                        reviews__status=status_param,
                    )
            elif status_param != "unseen":
                qs = qs.none()
        if srs_state in ("new", "learning", "review", "relearning"):
            if self.request.user.is_authenticated:
                if srs_state == "new":
                    qs = qs.exclude(
                        reviews__user=self.request.user,
                        reviews__state__in=[
                            CardReview.ReviewState.LEARNING,
                            CardReview.ReviewState.REVIEW,
                            CardReview.ReviewState.RELEARNING,
                        ],
                    )
                else:
                    qs = qs.filter(
                        reviews__user=self.request.user,
                        reviews__state=srs_state,
                    )
            elif srs_state != "new":
                qs = qs.none()
        return qs

    def list(self, request: Request, *args, **kwargs) -> Response:
        page_param = request.query_params.get("page", "").strip()
        should_paginate = bool(page_param and page_param.lower() != "all")
        now_dt = timezone.now()

        if should_paginate:
            try:
                page = max(1, int(page_param))
            except (ValueError, TypeError):
                page = 1

            page_size_param = request.query_params.get("page_size", "").strip()
            try:
                page_size = (
                    max(1, min(100, int(page_size_param)))
                    if page_size_param
                    else 30
                )
            except (ValueError, TypeError):
                page_size = 30

            qs = self.filter_queryset(self.get_queryset())
            total = qs.count()
            total_pages = (total + page_size - 1) // page_size if total > 0 else 0
            offset = (page - 1) * page_size
            cards = list(qs[offset : offset + page_size])
            card_ids = [c.id for c in cards]
            srs_states = {}

            if request.user.is_authenticated and card_ids:
                reviews = CardReview.objects.filter(
                    user=request.user, card_id__in=card_ids
                )
                for rev in reviews:
                    srs_states[str(rev.card_id)] = serialize_srs_state(
                        rev.to_srs_dict(), now=now_dt
                    )

            serializer = self.get_serializer(cards, many=True)
            return Response(
                {
                    "total": total,
                    "page": page,
                    "page_size": page_size,
                    "total_pages": total_pages,
                    "has_next": (offset + len(cards)) < total,
                    "lessons": self.get_base_queryset().distinct_lessons(),
                    "results": serializer.data,
                    "srs_states": srs_states,
                }
            )

        cards = list(self.filter_queryset(self.get_queryset()))
        card_ids = [c.id for c in cards]
        srs_states = {}
        raw_reviews_by_id = {}

        if request.user.is_authenticated and card_ids:
            reviews = CardReview.objects.filter(
                user=request.user, card_id__in=card_ids
            )
            for rev in reviews:
                raw_reviews_by_id[rev.card_id] = rev
                srs_states[str(rev.card_id)] = serialize_srs_state(
                    rev.to_srs_dict(), now=now_dt
                )

        if (
            request.query_params.get("due", "").strip().lower() in ("true", "1", "yes")
            and raw_reviews_by_id
        ):
            cards.sort(
                key=lambda c: (
                    0
                    if raw_reviews_by_id.get(c.id)
                    and raw_reviews_by_id[c.id].state
                    in (
                        CardReview.ReviewState.LEARNING,
                        CardReview.ReviewState.RELEARNING,
                    )
                    else 1,
                    raw_reviews_by_id[c.id].due_at.timestamp()
                    if raw_reviews_by_id.get(c.id)
                    and raw_reviews_by_id[c.id].due_at
                    else 0.0,
                    c.id,
                )
            )
            card_ids = [c.id for c in cards]

        serializer = self.get_serializer(cards, many=True)
        srs_summary = compute_anki_queue_summary(card_ids, srs_states, now=now_dt)

        return Response(
            {
                "total": len(serializer.data),
                "lessons": self.get_base_queryset().distinct_lessons(),
                "results": serializer.data,
                "srs_states": srs_states,
                "srs_summary": srs_summary,
            }
        )

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_update(self, serializer):
        instance = serializer.instance
        orig_course_id = instance.course_id
        orig_lesson = instance.lesson

        update_all_in_course = serializer.validated_data.pop(
            "update_all_in_course", False
        )
        updated_card = serializer.save()

        if update_all_in_course:
            CourseCardBulkUpdateService.propagate(
                user=self.request.user,
                updated_card=updated_card,
                validated_data=serializer.validated_data,
                orig_course_id=orig_course_id,
                orig_lesson=orig_lesson,
            )

    @action(detail=True, methods=["post"], permission_classes=[AllowAny])
    def review(self, request: Request, pk=None) -> Response:
        """Execute Anki spaced repetition step on a card and persist for authenticated users."""
        card = self.get_object()
        input_serializer = CardReviewInputSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)

        payload = CardReviewService.submit_review(
            user=request.user,
            card=card,
            rating_num=input_serializer.validated_data["rating"],
            client_state=input_serializer.validated_data.get("current_state"),
        )
        return Response(payload, status=status.HTTP_200_OK)

    @action(detail=False, methods=["get"], permission_classes=[AllowAny])
    def reviews(self, request: Request) -> Response:
        """Return SRS states map and Anki queue summary for the current user."""
        now_dt = timezone.now()
        base_card_ids = list(
            self.get_base_queryset().values_list("id", flat=True)
        )
        srs_states = {}
        if request.user.is_authenticated and base_card_ids:
            qs = CardReview.objects.filter(
                user=request.user, card_id__in=base_card_ids
            )
            for rev in qs:
                srs_states[str(rev.card_id)] = serialize_srs_state(
                    rev.to_srs_dict(), now=now_dt
                )
        summary = compute_anki_queue_summary(base_card_ids, srs_states, now=now_dt)
        return Response(
            {
                "srs_states": srs_states,
                "srs_summary": summary,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def sync_reviews(self, request: Request) -> Response:
        """Bulk-synchronize client SRS state map into persistent CardReview records."""
        result = CardReviewService.sync_bulk_reviews(
            user=request.user,
            raw_reviews=request.data.get("reviews"),
        )
        return Response(result, status=status.HTTP_200_OK)


class CardListAPIView(APIView):
    """Return study cards (defaults to grammar) with optional lesson, level, and search filters."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        enforce_guest_access(request)
        enforce_module_enabled("study.cards", request.user)
        enforce_view_permission(
            request.user,
            ("cards.view", "cards.view_all", "cards.edit", "cards.delete"),
        )
        card_type = request.query_params.get("type", Card.CardType.GRAMMAR)
        level = request.query_params.get("level", "")
        lesson = request.query_params.get("lesson", "")
        search = request.query_params.get("search", "")

        base_qs = (
            Card.objects.visible_to(request.user)
            .by_type(card_type)
            .by_level(level)
        )
        filtered_qs = base_qs.by_lesson(lesson).search(search)

        serializer = CardSerializer(
            filtered_qs, many=True, context={"request": request}
        )
        return Response(
            {
                "total": len(serializer.data),
                "lessons": base_qs.distinct_lessons(),
                "results": serializer.data,
            }
        )

