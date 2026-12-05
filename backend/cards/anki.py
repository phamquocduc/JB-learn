from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.utils.translation import gettext as _

ANKI_DEFAULT_CONFIG = {
    "learning_steps_minutes": (1, 10),
    "relearning_steps_minutes": (10,),
    "graduating_interval_days": 1,
    "easy_interval_days": 4,
    "starting_ease": 2.5,
    "minimum_ease": 1.3,
    "easy_bonus": 1.3,
    "hard_factor": 1.2,
    "lapse_new_interval_factor": 0.5,
    "minimum_lapse_interval_days": 1,
    "max_interval_days": 36500,
    "mature_interval_days": 21,
}

RATING_MAP = {
    0: 0,
    "0": 0,
    "unseen": 0,
    "reset": 0,
    1: 1,
    "1": 1,
    "again": 1,
    2: 2,
    "2": 2,
    "hard": 2,
    "learned": 2,
    3: 3,
    "3": 3,
    "good": 3,
    "remembered": 3,
    4: 4,
    "4": 4,
    "easy": 4,
    "mastered": 4,
}


def normalize_rating(rating: Any) -> int:
    """Convert numeric (0-4), Anki ('again'|'hard'|'good'|'easy'), or JB status ('learned'|'remembered'|'mastered'|'unseen') into 0..4."""
    if isinstance(rating, bool) or rating is None:
        raise ValueError(_("Giá trị đánh giá (rating) không hợp lệ."))
    if isinstance(rating, str):
        key = rating.strip().lower()
    else:
        key = rating
    if key not in RATING_MAP:
        raise ValueError(
            _(
                "Giá trị rating không hợp lệ. Chấp nhận: 1-4, 'again', 'hard', 'good', 'easy', 'learned', 'remembered', 'mastered', 'unseen'."
            )
        )
    return RATING_MAP[key]


def default_srs_state() -> dict[str, Any]:
    """Return initial Anki state for an unseen card."""
    return {
        "state": "new",
        "status": "unseen",
        "step_index": 0,
        "interval": 0,
        "learning_minutes": 0,
        "ease_factor": ANKI_DEFAULT_CONFIG["starting_ease"],
        "repetitions": 0,
        "lapses": 0,
        "due_at": None,
        "last_reviewed_at": None,
        "last_rating": None,
    }


def _ensure_datetime(val: Any) -> datetime | None:
    if val is None:
        return None
    if isinstance(val, datetime):
        if timezone.is_naive(val):
            return timezone.make_aware(val)
        return val
    if isinstance(val, (int, float)):
        # Support epoch milliseconds or seconds
        ts = val / 1000.0 if val > 1e11 else float(val)
        return datetime.fromtimestamp(ts, tz=timezone.utc)
    if isinstance(val, str):
        s = val.strip()
        if not s:
            return None
        parsed = parse_datetime(s)
        if parsed is not None:
            if timezone.is_naive(parsed):
                return timezone.make_aware(parsed)
            return parsed
    return None


def normalize_srs_state(raw: dict[str, Any] | None) -> dict[str, Any]:
    """Sanitize a raw SRS dictionary or model state into canonical fields."""
    base = default_srs_state()
    if not raw or not isinstance(raw, dict):
        return base

    state = str(raw.get("state") or "new").strip().lower()
    if state not in ("new", "learning", "review", "relearning"):
        state = "new"

    status = str(raw.get("status") or "unseen").strip().lower()
    if status not in ("unseen", "learned", "remembered", "mastered"):
        if state == "new":
            status = "unseen"
        elif state in ("learning", "relearning"):
            status = "learned"
        else:
            status = "remembered"

    try:
        step_index = max(0, int(raw.get("step_index") or 0))
    except (ValueError, TypeError):
        step_index = 0

    try:
        interval = max(0, int(raw.get("interval") or 0))
    except (ValueError, TypeError):
        interval = 0

    try:
        learning_minutes = max(0, int(raw.get("learning_minutes") or 0))
    except (ValueError, TypeError):
        learning_minutes = 0
    if learning_minutes <= 0:
        if state == "relearning":
            relearn_steps = ANKI_DEFAULT_CONFIG["relearning_steps_minutes"]
            learning_minutes = relearn_steps[min(step_index, len(relearn_steps) - 1)]
        elif state == "learning":
            learn_steps = ANKI_DEFAULT_CONFIG["learning_steps_minutes"]
            learning_minutes = learn_steps[min(step_index, len(learn_steps) - 1)]

    try:
        ease_factor = float(
            raw.get("ease_factor") or ANKI_DEFAULT_CONFIG["starting_ease"]
        )
        ease_factor = max(ANKI_DEFAULT_CONFIG["minimum_ease"], ease_factor)
    except (ValueError, TypeError):
        ease_factor = ANKI_DEFAULT_CONFIG["starting_ease"]

    try:
        repetitions = max(0, int(raw.get("repetitions") or 0))
    except (ValueError, TypeError):
        repetitions = 0

    try:
        lapses = max(0, int(raw.get("lapses") or 0))
    except (ValueError, TypeError):
        lapses = 0

    due_at = _ensure_datetime(raw.get("due_at"))
    last_reviewed_at = _ensure_datetime(raw.get("last_reviewed_at"))
    last_rating = raw.get("last_rating")
    if last_rating not in (1, 2, 3, 4):
        last_rating = None

    return {
        "state": state,
        "status": status,
        "step_index": step_index,
        "interval": interval,
        "learning_minutes": learning_minutes,
        "ease_factor": round(ease_factor, 4),
        "repetitions": repetitions,
        "lapses": lapses,
        "due_at": due_at,
        "last_reviewed_at": last_reviewed_at,
        "last_rating": last_rating,
    }


def format_interval_vi(state: str, interval_days: int, learning_minutes: int) -> str:
    """Format an Anki interval into the active language (Vietnamese by default)."""
    if state in ("learning", "relearning") or (interval_days <= 0 and learning_minutes > 0):
        mins = max(1, int(learning_minutes or 1))
        if mins < 60:
            return _("%(count)s phút") % {"count": mins}
        hours = round(mins / 60, 1)
        return _("%(count)s giờ") % {"count": f"{hours:g}"}

    days = max(1, int(interval_days or 1))
    if days < 30:
        return _("%(count)s ngày") % {"count": days}
    if days < 365:
        months = round(days / 30.0, 1)
        return _("%(count)s tháng") % {"count": f"{months:g}"}
    years = round(days / 365.0, 1)
    return _("%(count)s năm") % {"count": f"{years:g}"}


@dataclass(frozen=True)
class SrsTransitionContext:
    """Immutable snapshot passed into SRS state handlers."""

    cur: dict[str, Any]
    now_dt: datetime
    cfg: dict[str, Any]

    @property
    def step_index(self) -> int:
        return self.cur["step_index"]

    @property
    def interval(self) -> int:
        return self.cur["interval"]

    @property
    def ease_factor(self) -> float:
        return self.cur["ease_factor"]

    @property
    def repetitions(self) -> int:
        return self.cur["repetitions"] + 1

    @property
    def lapses(self) -> int:
        return self.cur["lapses"]


def _compute_step_hard_minutes(steps: tuple[int, ...], step_index: int) -> int:
    if step_index == 0 and len(steps) >= 2:
        return int(round((steps[0] + steps[1]) / 2.0))
    if step_index == 0 and len(steps) == 1:
        return max(1, int(round(steps[0] * 1.5)))
    return steps[min(step_index, len(steps) - 1)]


class CardSrsState(ABC):
    """State Pattern base for Anki SM-2 card states."""

    def handle(self, ctx: SrsTransitionContext, rating_num: int) -> dict[str, Any]:
        handlers = {
            1: self.on_again,
            2: self.on_hard,
            3: self.on_good,
            4: self.on_easy,
        }
        return handlers[rating_num](ctx)

    @abstractmethod
    def on_again(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        ...

    @abstractmethod
    def on_hard(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        ...

    @abstractmethod
    def on_good(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        ...

    @abstractmethod
    def on_easy(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        ...

    @staticmethod
    def _build_transition(
        ctx: SrsTransitionContext,
        *,
        state: str,
        status: str,
        step_index: int,
        interval: int,
        learning_minutes: int,
        due_at: datetime,
        ease_factor: float | None = None,
        lapses: int | None = None,
    ) -> dict[str, Any]:
        return {
            "state": state,
            "status": status,
            "step_index": step_index,
            "interval": interval,
            "learning_minutes": learning_minutes,
            "ease_factor": round(
                ctx.ease_factor if ease_factor is None else ease_factor, 4
            ),
            "repetitions": ctx.repetitions,
            "lapses": ctx.lapses if lapses is None else lapses,
            "due_at": due_at,
        }


class _StepBasedState(CardSrsState):
    """Shared step-progression logic for Learning and Relearning states."""

    state_name: str
    steps_config_key: str

    def _steps(self, ctx: SrsTransitionContext) -> tuple[int, ...]:
        return ctx.cfg[self.steps_config_key]

    def _base_interval(self, ctx: SrsTransitionContext) -> int:
        return 0

    def _graduated_status(self, ctx: SrsTransitionContext, next_interval: int) -> str:
        return "remembered"

    def on_again(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        mins = self._steps(ctx)[0]
        return self._build_transition(
            ctx,
            state=self.state_name,
            status="learned",
            step_index=0,
            interval=self._base_interval(ctx),
            learning_minutes=mins,
            due_at=ctx.now_dt + timedelta(minutes=mins),
        )

    def on_hard(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        mins = _compute_step_hard_minutes(self._steps(ctx), ctx.step_index)
        return self._build_transition(
            ctx,
            state=self.state_name,
            status="learned",
            step_index=ctx.step_index,
            interval=self._base_interval(ctx),
            learning_minutes=mins,
            due_at=ctx.now_dt + timedelta(minutes=mins),
        )

    def on_good(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        steps = self._steps(ctx)
        next_step = ctx.step_index + 1
        if next_step < len(steps):
            mins = steps[next_step]
            return self._build_transition(
                ctx,
                state=self.state_name,
                status="remembered",
                step_index=next_step,
                interval=self._base_interval(ctx),
                learning_minutes=mins,
                due_at=ctx.now_dt + timedelta(minutes=mins),
            )
        next_interval = self._graduating_interval(ctx)
        return self._build_transition(
            ctx,
            state="review",
            status=self._graduated_status(ctx, next_interval),
            step_index=0,
            interval=next_interval,
            learning_minutes=0,
            due_at=ctx.now_dt + timedelta(days=next_interval),
        )

    def _graduating_interval(self, ctx: SrsTransitionContext) -> int:
        return ctx.cfg["graduating_interval_days"]


class NewOrLearningState(_StepBasedState):
    state_name = "learning"
    steps_config_key = "learning_steps_minutes"

    def on_easy(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        next_interval = ctx.cfg["easy_interval_days"]
        return self._build_transition(
            ctx,
            state="review",
            status="mastered",
            step_index=0,
            interval=next_interval,
            learning_minutes=0,
            due_at=ctx.now_dt + timedelta(days=next_interval),
        )


class RelearningState(_StepBasedState):
    state_name = "relearning"
    steps_config_key = "relearning_steps_minutes"

    def _base_interval(self, ctx: SrsTransitionContext) -> int:
        return max(ctx.cfg["minimum_lapse_interval_days"], ctx.interval)

    def _graduating_interval(self, ctx: SrsTransitionContext) -> int:
        return self._base_interval(ctx)

    def _graduated_status(self, ctx: SrsTransitionContext, next_interval: int) -> str:
        return (
            "mastered"
            if next_interval >= ctx.cfg["mature_interval_days"]
            else "remembered"
        )

    def on_easy(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        next_interval = min(
            ctx.cfg["max_interval_days"],
            max(ctx.cfg["easy_interval_days"], ctx.interval + 1),
        )
        return self._build_transition(
            ctx,
            state="review",
            status="mastered",
            step_index=0,
            interval=next_interval,
            learning_minutes=0,
            due_at=ctx.now_dt + timedelta(days=next_interval),
        )


class ReviewState(CardSrsState):
    @staticmethod
    def _days_late(ctx: SrsTransitionContext) -> float:
        due_at = ctx.cur["due_at"]
        if due_at is not None and ctx.now_dt > due_at:
            return max(0.0, (ctx.now_dt - due_at).total_seconds() / 86400.0)
        return 0.0

    def on_again(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        prev_ivl = max(1, ctx.interval)
        ease_factor = max(ctx.cfg["minimum_ease"], round(ctx.ease_factor - 0.20, 4))
        next_interval = max(
            ctx.cfg["minimum_lapse_interval_days"],
            int(round(prev_ivl * ctx.cfg["lapse_new_interval_factor"])),
        )
        mins = ctx.cfg["relearning_steps_minutes"][0]
        return self._build_transition(
            ctx,
            state="relearning",
            status="learned",
            step_index=0,
            interval=next_interval,
            learning_minutes=mins,
            due_at=ctx.now_dt + timedelta(minutes=mins),
            ease_factor=ease_factor,
            lapses=ctx.lapses + 1,
        )

    def on_hard(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        prev_ivl = max(1, ctx.interval)
        ease_factor = max(ctx.cfg["minimum_ease"], round(ctx.ease_factor - 0.15, 4))
        hard_ivl = max(prev_ivl + 1, int(round(prev_ivl * ctx.cfg["hard_factor"])))
        next_interval = min(ctx.cfg["max_interval_days"], hard_ivl)
        return self._build_transition(
            ctx,
            state="review",
            status="learned",
            step_index=0,
            interval=next_interval,
            learning_minutes=0,
            due_at=ctx.now_dt + timedelta(days=next_interval),
            ease_factor=ease_factor,
        )

    def on_good(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        prev_ivl = max(1, ctx.interval)
        days_late = self._days_late(ctx)
        hard_ivl = max(prev_ivl + 1, int(round(prev_ivl * ctx.cfg["hard_factor"])))
        good_ivl = max(
            hard_ivl,
            int(round((prev_ivl + days_late / 2.0) * ctx.ease_factor)),
        )
        next_interval = min(ctx.cfg["max_interval_days"], good_ivl)
        next_status = (
            "mastered"
            if next_interval >= ctx.cfg["mature_interval_days"]
            else "remembered"
        )
        return self._build_transition(
            ctx,
            state="review",
            status=next_status,
            step_index=0,
            interval=next_interval,
            learning_minutes=0,
            due_at=ctx.now_dt + timedelta(days=next_interval),
        )

    def on_easy(self, ctx: SrsTransitionContext) -> dict[str, Any]:
        prev_ivl = max(1, ctx.interval)
        days_late = self._days_late(ctx)
        old_ease = ctx.ease_factor
        ease_factor = max(ctx.cfg["minimum_ease"], round(old_ease + 0.15, 4))
        hard_ivl = max(prev_ivl + 1, int(round(prev_ivl * ctx.cfg["hard_factor"])))
        good_ivl = max(
            hard_ivl,
            int(round((prev_ivl + days_late / 2.0) * old_ease)),
        )
        easy_ivl = max(
            good_ivl + 1,
            int(round((prev_ivl + days_late) * ease_factor * ctx.cfg["easy_bonus"])),
        )
        next_interval = min(ctx.cfg["max_interval_days"], easy_ivl)
        return self._build_transition(
            ctx,
            state="review",
            status="mastered",
            step_index=0,
            interval=next_interval,
            learning_minutes=0,
            due_at=ctx.now_dt + timedelta(days=next_interval),
            ease_factor=ease_factor,
        )


class SrsSchedulerStrategy(ABC):
    """Strategy interface for Spaced Repetition scheduling algorithms."""

    @abstractmethod
    def schedule(
        self,
        current_raw: dict[str, Any] | None,
        rating: Any,
        now: datetime | None = None,
    ) -> dict[str, Any]:
        ...


class Sm2SchedulerStrategy(SrsSchedulerStrategy):
    """Anki SM-2 algorithm backed by CardSrsState transitions."""

    _STATE_HANDLERS: dict[str, CardSrsState] = {
        "new": NewOrLearningState(),
        "learning": NewOrLearningState(),
        "relearning": RelearningState(),
        "review": ReviewState(),
    }

    def __init__(self, config: dict[str, Any] | None = None):
        self.config = config or ANKI_DEFAULT_CONFIG

    def schedule(
        self,
        current_raw: dict[str, Any] | None,
        rating: Any,
        now: datetime | None = None,
    ) -> dict[str, Any]:
        rating_num = normalize_rating(rating)
        if rating_num == 0:
            return default_srs_state()

        now_dt = _ensure_datetime(now) or timezone.now()
        cur = normalize_srs_state(current_raw)
        ctx = SrsTransitionContext(cur=cur, now_dt=now_dt, cfg=self.config)
        state_handler = self._STATE_HANDLERS.get(
            cur["state"], self._STATE_HANDLERS["new"]
        )
        result = state_handler.handle(ctx, rating_num)
        result["last_reviewed_at"] = now_dt
        result["last_rating"] = rating_num
        result["interval_display"] = format_interval_vi(
            result["state"], result["interval"], result["learning_minutes"]
        )
        return result


DEFAULT_SRS_SCHEDULER: SrsSchedulerStrategy = Sm2SchedulerStrategy()


def schedule_card_review(
    current_raw: dict[str, Any] | None,
    rating: Any,
    now: datetime | None = None,
    scheduler: SrsSchedulerStrategy = DEFAULT_SRS_SCHEDULER,
) -> dict[str, Any]:
    """
    Execute one step of the active Spaced Repetition Strategy (SM-2 by default).

    Returns updated SRS state dictionary with `due_at` as timezone-aware datetime.
    """
    return scheduler.schedule(current_raw, rating, now=now)


def get_interval_previews(
    current_raw: dict[str, Any] | None,
    now: datetime | None = None,
) -> dict[str, str]:
    """Compute human-readable next interval labels for all 4 Anki ratings."""
    now_dt = _ensure_datetime(now) or timezone.now()
    again_res = schedule_card_review(current_raw, 1, now=now_dt)
    hard_res = schedule_card_review(current_raw, 2, now=now_dt)
    good_res = schedule_card_review(current_raw, 3, now=now_dt)
    easy_res = schedule_card_review(current_raw, 4, now=now_dt)
    return {
        "again": again_res["interval_display"],
        "hard": hard_res["interval_display"],
        "good": good_res["interval_display"],
        "easy": easy_res["interval_display"],
        "learned": hard_res["interval_display"],
        "remembered": good_res["interval_display"],
        "mastered": easy_res["interval_display"],
    }


def is_card_due(srs_raw: dict[str, Any] | None, now: datetime | None = None) -> bool:
    """Return True if a studied card is currently due for review."""
    if not srs_raw:
        return False
    cur = normalize_srs_state(srs_raw)
    if cur["state"] == "new":
        return False
    now_dt = _ensure_datetime(now) or timezone.now()
    if cur["due_at"] is None:
        return True
    return cur["due_at"] <= now_dt


def serialize_srs_state(
    srs_raw: dict[str, Any] | None,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Format an SRS state dictionary for JSON API responses including interval previews."""
    now_dt = _ensure_datetime(now) or timezone.now()
    cur = normalize_srs_state(srs_raw)
    due = is_card_due(cur, now=now_dt)
    interval_display = (
        _("Chưa học")
        if cur["state"] == "new"
        else format_interval_vi(cur["state"], cur["interval"], cur["learning_minutes"])
    )
    return {
        "state": cur["state"],
        "status": cur["status"],
        "step_index": cur["step_index"],
        "interval": cur["interval"],
        "learning_minutes": cur["learning_minutes"],
        "ease_factor": cur["ease_factor"],
        "repetitions": cur["repetitions"],
        "lapses": cur["lapses"],
        "due_at": cur["due_at"].isoformat() if cur["due_at"] else None,
        "last_reviewed_at": (
            cur["last_reviewed_at"].isoformat() if cur["last_reviewed_at"] else None
        ),
        "last_rating": cur["last_rating"],
        "is_due": due,
        "interval_display": interval_display,
        "next_intervals": get_interval_previews(cur, now=now_dt),
    }


def compute_anki_queue_summary(
    card_ids: list[int],
    srs_map: dict[int, dict[str, Any]],
    now: datetime | None = None,
) -> dict[str, int]:
    """Calculate Anki's 3-queue counters (New, Learning, Review Due) across a set of cards."""
    now_dt = _ensure_datetime(now) or timezone.now()
    new_count = 0
    learning_count = 0
    review_due_count = 0
    graduated_count = 0

    for cid in card_ids:
        raw = srs_map.get(cid) or srs_map.get(str(cid))
        if not raw:
            new_count += 1
            continue
        cur = normalize_srs_state(raw)
        st = cur["state"]
        if st == "new":
            new_count += 1
        elif st in ("learning", "relearning"):
            learning_count += 1
            if is_card_due(cur, now=now_dt):
                review_due_count += 1
        elif st == "review":
            graduated_count += 1
            if is_card_due(cur, now=now_dt):
                review_due_count += 1

    return {
        "new_count": new_count,
        "learning_count": learning_count,
        "due_count": review_due_count,
        "review_count": graduated_count,
    }
