from django.contrib import admin

from .models import Classroom, ClassroomMember


@admin.register(Classroom)
class ClassroomAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "level",
        "teacher",
        "invite_code",
        "invite_enabled",
        "require_approval",
        "invite_uses_count",
        "invite_max_uses",
        "is_active",
    )
    list_filter = ("level", "invite_enabled", "require_approval", "is_active")
    search_fields = ("name", "invite_code", "teacher__username", "teacher__email")


@admin.register(ClassroomMember)
class ClassroomMemberAdmin(admin.ModelAdmin):
    list_display = ("id", "classroom", "user", "role", "status", "joined_at")
    list_filter = ("role", "status")
    search_fields = ("classroom__name", "user__username", "user__email")
